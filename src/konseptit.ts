// Konseptit (migraatio 0015, 7.12.2026). Omistaja tallentaa X:stä paljon
// infograafeja ja kehikkoja, jotka hukkuivat muun pinon sekaan: rikastus luki
// kuvat mutta jätti talteen vain tekstin. Nyt jokaisesta X- tai
// some-tallennuksesta tehdään joko konseptikortti (kehikko selitettynä ja
// kuvana, ydinkohdat, kokeile) tai lyhyt juttu, ja ne näkyvät omassa
// osiossaan /konseptit alkuperäisine kuvineen. Kirjoittaja on rutiini tai
// Claude skillin skills/lukupino-konsepti ohjeella; sivut ovat
// konseptisivut.ts:ssä.

import { nowIso, type FileRef } from "./db";

export const KONSEPTI_TYYPIT = ["konsepti", "lyhyt"] as const;
export type KonseptiTyyppi = (typeof KONSEPTI_TYYPIT)[number];
export const MAX_KONSEPTI = 60_000;
export const MAX_NIMI = 120;
export const MAX_YDIN = 400;

export function parseTyyppi(v: unknown): KonseptiTyyppi | null {
	return KONSEPTI_TYYPIT.includes(v as KonseptiTyyppi) ? (v as KonseptiTyyppi) : null;
}

export interface Konsepti {
	bookmark_id: string;
	tyyppi: KonseptiTyyppi;
	nimi: string;
	ydin: string;
	text: string;
	created_at: string;
	updated_at: string;
}

export async function getKonsepti(d1: D1Database, bookmarkId: string): Promise<Konsepti | null> {
	const r = (await d1
		.prepare("SELECT k.*, b.konsepti AS tyyppi FROM konseptit k JOIN bookmarks b ON b.id = k.bookmark_id WHERE k.bookmark_id = ?")
		.bind(bookmarkId)
		.first()) as unknown as Konsepti | null;
	return r ?? null;
}

export type KonseptiInput = { tyyppi?: unknown; nimi?: unknown; ydin?: unknown; text?: unknown };

/** Tarkista kentät; palauttaa virheen suomeksi tai siivotut arvot. */
export function tarkistaKonsepti(i: KonseptiInput): { error: string } | { tyyppi: KonseptiTyyppi; nimi: string; ydin: string; text: string } {
	const tyyppi = parseTyyppi(i.tyyppi);
	if (!tyyppi) return { error: "tyyppi on konsepti tai lyhyt" };
	const nimi = typeof i.nimi === "string" ? i.nimi.trim() : "";
	const ydin = typeof i.ydin === "string" ? i.ydin.trim() : "";
	const text = typeof i.text === "string" ? i.text.trim() : "";
	if (!nimi || nimi.length > MAX_NIMI) return { error: `nimi puuttuu tai on yli ${MAX_NIMI} merkkiä` };
	if (!ydin || ydin.length > MAX_YDIN) return { error: `ydin puuttuu tai on yli ${MAX_YDIN} merkkiä` };
	if (!text) return { error: "text puuttuu" };
	if (text.length > MAX_KONSEPTI) return { error: `text on yli ${MAX_KONSEPTI} merkkiä` };
	return { tyyppi, nimi, ydin, text };
}

/** Tallenna tai korvaa. False, jos kirjanmerkkiä ei ole. */
export async function putKonsepti(d1: D1Database, bookmarkId: string, k: { tyyppi: KonseptiTyyppi; nimi: string; ydin: string; text: string }): Promise<boolean> {
	const exists = await d1.prepare("SELECT 1 FROM bookmarks WHERE id = ?").bind(bookmarkId).first();
	if (!exists) return false;
	const now = nowIso();
	await d1.batch([
		d1
			.prepare(
				`INSERT INTO konseptit (bookmark_id, nimi, ydin, text, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)
				 ON CONFLICT(bookmark_id) DO UPDATE SET nimi = excluded.nimi, ydin = excluded.ydin, text = excluded.text, updated_at = excluded.updated_at`,
			)
			.bind(bookmarkId, k.nimi, k.ydin, k.text, now, now),
		d1.prepare("UPDATE bookmarks SET konsepti = ? WHERE id = ?").bind(k.tyyppi, bookmarkId),
	]);
	return true;
}

/** Poista kortti (esim. väärin luokiteltu); tallennus jää. */
export async function deleteKonsepti(d1: D1Database, bookmarkId: string): Promise<boolean> {
	const r = await d1.prepare("UPDATE bookmarks SET konsepti = NULL WHERE id = ?").bind(bookmarkId).run();
	await d1.prepare("DELETE FROM konseptit WHERE bookmark_id = ?").bind(bookmarkId).run();
	return r.meta.changes > 0;
}

export interface KonseptiRivi {
	id: string;
	tyyppi: KonseptiTyyppi;
	nimi: string;
	ydin: string;
	url: string;
	lists: string[];
	rating: number | null;
	saved_at: string;
	/** Kansikuva: ensimmäinen liitetty kuva (/file/…) tai tallennuksen oma kuva. */
	kansi: string | null;
	kuvia: number;
}

const kuvat = (files: FileRef[]) => files.filter((f) => f.type.startsWith("image/"));

function parseJson<T>(raw: unknown, fallback: T): T {
	try {
		const v = JSON.parse(String(raw ?? ""));
		return v ?? fallback;
	} catch {
		return fallback;
	}
}

/** Osion lista, uusin tallennus ensin. */
export async function listKonseptit(d1: D1Database, opts: { tyyppi?: KonseptiTyyppi | null; limit?: number } = {}): Promise<KonseptiRivi[]> {
	const limit = Math.min(Math.max(Number(opts.limit) || 200, 1), 500);
	const where = opts.tyyppi ? "AND b.konsepti = ?" : "";
	const stmt = d1.prepare(
		`SELECT b.id, b.konsepti AS tyyppi, k.nimi, k.ydin, b.url, b.lists_json, b.rating, b.saved_at, b.image_url, b.files_json
		 FROM konseptit k JOIN bookmarks b ON b.id = k.bookmark_id
		 WHERE b.konsepti IS NOT NULL ${where} ORDER BY b.saved_at DESC LIMIT ?`,
	);
	const rows = await (opts.tyyppi ? stmt.bind(opts.tyyppi, limit) : stmt.bind(limit)).all();
	return (rows.results as Record<string, unknown>[]).map((r) => {
		const files = kuvat(parseJson<FileRef[]>(r.files_json, []).filter((f) => f && typeof f.key === "string" && typeof f.type === "string"));
		return {
			id: r.id as string,
			tyyppi: r.tyyppi as KonseptiTyyppi,
			nimi: r.nimi as string,
			ydin: r.ydin as string,
			url: r.url as string,
			lists: parseJson<string[]>(r.lists_json, []),
			rating: (r.rating as number) ?? null,
			saved_at: r.saved_at as string,
			kansi: files.length ? `/file/${files[0].key}` : ((r.image_url as string) ?? null),
			kuvia: files.length,
		};
	});
}
