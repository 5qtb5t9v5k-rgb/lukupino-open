// Omat listat (20.12.2026): omistajan kokoamat, järjestetyt listat, esim.
// kuuntelulista Spotify-jaksoista. Omistaja halusi soittolistan kaltaisen
// näkymän, jonka agentti täyttää MCP:llä ("vie kaikki 2026 Spotify-jaksot
// kuuntelulistalle"). Suunnitelma: docs/superpowers/specs/2026-12-20-omat-listat-design.md
// (vain yksityisessä repossa).
//
// Erillään aiheista: tämä moduuli ei lue eikä kirjoita lists-taulua tai
// lists_json-kenttää, joten tallennuksen aihe ja väri pysyvät ennallaan.
//
// Kaikki logiikka ja virheet ovat täällä; REST (src/api.ts), MCP (src/mcp.ts)
// ja sivu (src/omalistasivu.ts) ovat kääreitä. Lisäys ja siirto tehdään
// muutamalla kyselyllä json_each-funktiolla eikä kyselyllä riviä kohden:
// ilmaistason Workerilla on sekä suoritinaika- että kyselyraja.

import { type Db, newId, nowIso } from "./db";

export const MAX_NIMI = 80;
export const MAX_KERRALLA = 200;
export const MAX_LISTALLA = 500;

/** Virhe suomeksi; näytetään käyttäjälle tai agentille sellaisenaan. */
export type Virhe = { error: string };
export interface OmaLista {
	id: string;
	nimi: string;
	maara: number;
	luotu_at: string;
	paivitetty_at: string;
}
/** Listan rivi; paikka on näkyvä järjestysnumero 1…n. luettava = lähdetekstiä
 *  on lukunäkymään (vähintään 200 merkkiä, ei tiedostoa), sama raja kuin Kirjastossa. */
export interface OmaRivi {
	paikka: number;
	luettava: boolean;
	lisatty_at: string;
	id: string;
	title: string | null;
	url: string;
	media: string | null;
	image_url: string | null;
	saved_at: string;
}

export function onVirhe(x: unknown): x is Virhe {
	return typeof x === "object" && x !== null && !Array.isArray(x) && typeof (x as Virhe).error === "string";
}

/** Vertailuavain: sama nimi eri kirjainkoolla on sama lista, myös ä ja ö. */
export function avain(nimi: string): string {
	return nimi.trim().toLocaleLowerCase("fi");
}

const OHJAUSMERKKI = /[\u0000-\u001f\u007f-\u009f]/;

/** Palauttaa trimmatun nimen tai virheen. */
export function tarkistaNimi(nimi: unknown): string | Virhe {
	if (typeof nimi !== "string" || !nimi.trim()) return { error: "Anna listan nimi." };
	const n = nimi.trim();
	if ([...n].length > MAX_NIMI) return { error: `Listan nimi on enintään ${MAX_NIMI} merkkiä.` };
	if (OHJAUSMERKKI.test(n)) return { error: "Listan nimessä ei saa olla rivinvaihtoja eikä muita ohjausmerkkejä." };
	return n;
}

const LISTA_SQL = `SELECT l.id, l.nimi, l.luotu_at, l.paivitetty_at,
  (SELECT COUNT(*) FROM omat_listarivit r WHERE r.lista_id = l.id) AS maara
  FROM omat_listat l`;

/** Kaikki listat, viimeksi muutettu ensin. */
export async function omatListat(d1: D1Database): Promise<OmaLista[]> {
	const r = await d1.prepare(`${LISTA_SQL} ORDER BY l.paivitetty_at DESC, l.nimi`).all<OmaLista>();
	return r.results ?? [];
}

export async function haeLista(d1: D1Database, ehto: { nimi: string } | { id: string }): Promise<OmaLista | null> {
	const [ehtoSql, arvo] = "id" in ehto ? ["l.id = ?", ehto.id] : ["l.avain = ?", avain(ehto.nimi)];
	return (await d1.prepare(`${LISTA_SQL} WHERE ${ehtoSql}`).bind(arvo).first<OmaLista>()) ?? null;
}

/** Listan tallennukset järjestyksessä. Poistetut tallennukset eivät näy (JOIN). */
export async function listanRivit(d1: D1Database, listaId: string): Promise<OmaRivi[]> {
	const r = await d1
		.prepare(
			`SELECT r.lisatty_at, b.id, b.title, b.url, b.media, b.image_url, b.saved_at,
			   (b.file_key IS NULL AND length(trim(coalesce(b.excerpt, ''))) >= 200) AS luettava
			 FROM omat_listarivit r JOIN bookmarks b ON b.id = r.bookmark_id
			 WHERE r.lista_id = ? ORDER BY r.paikka, r.lisatty_at, b.id`,
		)
		.bind(listaId)
		.all<Omit<OmaRivi, "paikka" | "luettava"> & { luettava: number }>();
	return (r.results ?? []).map((x, i) => ({ paikka: i + 1, ...x, luettava: !!x.luettava }));
}

/**
 * Hakuehdon osumat tallennusjärjestyksessä vanhimmasta uusimpaan, samoilla
 * kvalifioijilla kuin haku (media:podcast, after:2026-01-01 …). Tyhjä haku
 * tai yli MAX_KERRALLA osumaa on virhe.
 */
export async function idsHaulla(db: Db, haku: string): Promise<string[] | Virhe> {
	if (typeof haku !== "string" || !haku.trim()) return { error: "Anna hakuehto." };
	const ids: string[] = [];
	let cursor: string | undefined;
	for (;;) {
		const r = await db.search({ q: haku, sort: "asc", limit: 100, cursor });
		ids.push(...r.bookmarks.map((b) => b.id));
		if (ids.length > MAX_KERRALLA) {
			return { error: `Haku osui yli ${MAX_KERRALLA} tallennukseen. Rajaa hakua (esim. after:2026-11-01) tai lisää osissa.` };
		}
		if (!r.nextCursor) return ids;
		cursor = r.nextCursor;
	}
}

/**
 * Lisää tallennukset listan loppuun annetussa järjestyksessä. Luo listan,
 * jos sitä ei ole, mutta vain kun jotain lisätään. Toistot ja jo listalla
 * olevat ohitetaan; tuntemattomat tunnisteet palautetaan.
 */
export async function lisaaListalle(
	d1: D1Database,
	nimi: string,
	ids: string[],
): Promise<{ lista: OmaLista; lisatty: number; ohitettu: number; puuttuvat: string[] } | Virhe> {
	const n = tarkistaNimi(nimi);
	if (onVirhe(n)) return n;
	if (!Array.isArray(ids) || ids.some((x) => typeof x !== "string")) return { error: "Anna tallennusten tunnisteet listana." };
	if (ids.length > MAX_KERRALLA) {
		return { error: `Yhdellä kertaa voi lisätä enintään ${MAX_KERRALLA} tallennusta (nyt ${ids.length}). Lisää osissa.` };
	}
	const uniikit = [...new Set(ids)];
	const json = JSON.stringify(uniikit);
	const lista = await haeLista(d1, { nimi: n });
	const [olemassa, listalla, suurin] = await d1.batch<{ id?: string; bookmark_id?: string; m?: number }>([
		d1.prepare("SELECT id FROM bookmarks WHERE id IN (SELECT value FROM json_each(?))").bind(json),
		d1.prepare("SELECT bookmark_id FROM omat_listarivit WHERE lista_id = ? AND bookmark_id IN (SELECT value FROM json_each(?))").bind(lista?.id ?? "", json),
		d1.prepare("SELECT COALESCE(MAX(paikka), 0) AS m FROM omat_listarivit WHERE lista_id = ?").bind(lista?.id ?? ""),
	]);
	const loytyy = new Set(olemassa.results.map((r) => r.id));
	const jo = new Set(listalla.results.map((r) => r.bookmark_id));
	const puuttuvat = uniikit.filter((id) => !loytyy.has(id));
	const uudet = uniikit.filter((id) => loytyy.has(id) && !jo.has(id));
	if (!lista && !uudet.length) {
		return { error: "Mitään ei lisätty, joten listaa ei luotu." + (puuttuvat.length ? ` Tuntemattomat tunnisteet: ${puuttuvat.join(", ")}.` : "") };
	}
	const nyt = (lista?.maara ?? 0) + uudet.length;
	if (nyt > MAX_LISTALLA) {
		return { error: `Listalle mahtuu enintään ${MAX_LISTALLA} tallennusta (nyt ${lista?.maara ?? 0}, lisättäisiin ${uudet.length}).` };
	}
	const aika = nowIso();
	let listaId = lista?.id;
	if (!listaId) {
		// OR IGNORE: kaksi samanaikaista lisäystä samaan uuteen nimeen päätyvät samalle listalle.
		await d1
			.prepare("INSERT OR IGNORE INTO omat_listat (id, nimi, avain, luotu_at, paivitetty_at) VALUES (?, ?, ?, ?, ?)")
			.bind(newId(), n, avain(n), aika, aika)
			.run();
		listaId = (await haeLista(d1, { nimi: n }))!.id;
	}
	if (uudet.length) {
		const alku = (suurin.results[0]?.m ?? 0) + 1;
		await d1.batch([
			d1
				.prepare(
					`INSERT OR IGNORE INTO omat_listarivit (lista_id, bookmark_id, paikka, lisatty_at)
					 SELECT ?, j.value, ? + j.key, ? FROM json_each(?) j`,
				)
				.bind(listaId, alku, aika, JSON.stringify(uudet)),
			d1.prepare("UPDATE omat_listat SET paivitetty_at = ? WHERE id = ?").bind(aika, listaId),
		]);
	}
	return { lista: (await haeLista(d1, { id: listaId }))!, lisatty: uudet.length, ohitettu: jo.size, puuttuvat };
}

/** Poistaa tallennuksen listalta. null = listaa ei ole; false = ei ollut listalla. */
export async function poistaListalta(d1: D1Database, nimi: string, id: string): Promise<boolean | null> {
	const n = tarkistaNimi(nimi);
	if (onVirhe(n)) return null;
	const lista = await haeLista(d1, { nimi: n });
	if (!lista) return null;
	const r = await d1.prepare("DELETE FROM omat_listarivit WHERE lista_id = ? AND bookmark_id = ?").bind(lista.id, String(id)).run();
	if (!(r.meta.changes ?? 0)) return false;
	await d1.prepare("UPDATE omat_listat SET paivitetty_at = ? WHERE id = ?").bind(nowIso(), lista.id).run();
	return true;
}

/**
 * Siirtää tallennuksen kohtaan paikka (1 = ensimmäinen; yli lopun = viimeinen)
 * ja numeroi listan uudelleen yhdellä lauseella. null = listaa ei ole tai
 * tallennus ei ole listalla.
 */
export async function siirraListalla(d1: D1Database, nimi: string, id: string, paikka: number): Promise<OmaRivi[] | Virhe | null> {
	if (!Number.isInteger(paikka) || paikka < 1) return { error: "Paikka on kokonaisluku 1 tai suurempi (1 = ensimmäinen)." };
	const n = tarkistaNimi(nimi);
	if (onVirhe(n)) return null;
	const lista = await haeLista(d1, { nimi: n });
	if (!lista) return null;
	const r = await d1.prepare("SELECT bookmark_id FROM omat_listarivit WHERE lista_id = ? ORDER BY paikka, lisatty_at, bookmark_id").bind(lista.id).all<{ bookmark_id: string }>();
	const jarjestys = r.results.map((x) => x.bookmark_id);
	const kohta = jarjestys.indexOf(String(id));
	if (kohta < 0) return null;
	jarjestys.splice(kohta, 1);
	jarjestys.splice(Math.min(paikka, jarjestys.length + 1) - 1, 0, String(id));
	await d1.batch([
		d1
			.prepare("UPDATE omat_listarivit SET paikka = (SELECT j.key + 1 FROM json_each(?) j WHERE j.value = omat_listarivit.bookmark_id) WHERE lista_id = ?")
			.bind(JSON.stringify(jarjestys), lista.id),
		d1.prepare("UPDATE omat_listat SET paivitetty_at = ? WHERE id = ?").bind(nowIso(), lista.id),
	]);
	return listanRivit(d1, lista.id);
}

/** Poistaa listan ja sen rivit; tallennukset jäävät. False = listaa ei ollut. */
export async function poistaLista(d1: D1Database, nimi: string): Promise<boolean> {
	const n = tarkistaNimi(nimi);
	if (onVirhe(n)) return false;
	const lista = await haeLista(d1, { nimi: n });
	if (!lista) return false;
	await d1.batch([
		d1.prepare("DELETE FROM omat_listarivit WHERE lista_id = ?").bind(lista.id),
		d1.prepare("DELETE FROM omat_listat WHERE id = ?").bind(lista.id),
	]);
	return true;
}

/** Varmuuskopioon (/api/export): listat nimineen ja tunnisteet järjestyksessä. */
export async function vieOmatListat(d1: D1Database): Promise<Array<{ nimi: string; ids: string[] }>> {
	const r = await d1
		.prepare(
			`SELECT l.id, l.nimi, r.bookmark_id FROM omat_listat l
			 LEFT JOIN omat_listarivit r ON r.lista_id = l.id
			 ORDER BY l.luotu_at, l.id, r.paikka, r.lisatty_at, r.bookmark_id`,
		)
		.all<{ id: string; nimi: string; bookmark_id: string | null }>();
	const out: Array<{ id: string; nimi: string; ids: string[] }> = [];
	for (const x of r.results ?? []) {
		if (out[out.length - 1]?.id !== x.id) out.push({ id: x.id, nimi: x.nimi, ids: [] });
		if (x.bookmark_id) out[out.length - 1].ids.push(x.bookmark_id);
	}
	return out.map(({ nimi, ids }) => ({ nimi, ids }));
}
