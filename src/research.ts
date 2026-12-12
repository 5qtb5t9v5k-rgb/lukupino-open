// Tutkimus omassa taulussaan (migraatio 0012). Omistaja pyytää sen jakaessa
// numerolla 4 tai kortin Tutki-napilla; rutiini kirjoittaa sen sapluunalla
// skills/lukupino-tutki/SKILL.md ja tallentaa markdownina. Lukunäkymä on
// /tutkimus/:id (tutkimus.ts), joka saa valmiin HTML:n renderMarkdownilta.
//
// Tila on kirjanmerkillä (research_status): NULL → pyydetty → valmis, tai
// ei-onnistu syineen. Arvio (0–3) ei muutu: "4" on toimeksianto, ei arvosana.
//
// Ydin ja kolme nostoa (migraatio 0016, 11.12.2026): valmiita tutkimuksia oli
// 83, mutta kortista ei nähnyt, mitä tutkimus sanoo. Skilli kirjoittaa
// ytimen (yksi lause) ja kolme nostoa; palvelin laskee sanamäärän ja kuvien
// määrän tallennettaessa, jottei lista /tutkimukset koske teksteihin.
// luettu_at on omistajan merkki ja kirjoitetaan vain /ui-reitistä.

import { nowIso } from "./db";
import { VARIT } from "./teema";

export const RESEARCH_STATUS = ["pyydetty", "valmis", "ei-onnistu"] as const;
export type ResearchStatus = (typeof RESEARCH_STATUS)[number];
export const MAX_RESEARCH = 200_000;
/** Jakovalikon numero, joka tarkoittaa "tee tästä tutkimus". */
export const RESEARCH_RATING = 4;

export function wantsResearch(v: unknown): boolean {
	return Number(String(v ?? "").trim()) === RESEARCH_RATING;
}

/** Ytimen ja yhden noston enimmäispituus merkkeinä. */
export const MAX_YDIN = 240;

export interface Research {
	bookmark_id: string;
	text: string;
	note: string | null;
	created_at: string;
	/** Johtopäätös yhdellä lauseella; null, jos skilli ei ole kirjoittanut sitä. */
	ydin: string | null;
	/** Tasan kolme lausetta tai null. */
	nostot: string[] | null;
	/** Leipätekstin sanamäärä ilman kuvalohkoja; null ennen migraatiota 0016 tallennetuilla. */
	sanoja: number | null;
	kuvia: number | null;
	/** Omistajan merkki: milloin luettu. */
	luettu_at: string | null;
}

function parseNostot(raw: unknown): string[] | null {
	try {
		const v = JSON.parse(String(raw ?? ""));
		return Array.isArray(v) && v.length === 3 && v.every((x) => typeof x === "string") ? (v as string[]) : null;
	} catch {
		return null;
	}
}

export async function getResearch(d1: D1Database, bookmarkId: string): Promise<Research | null> {
	const r = (await d1.prepare("SELECT * FROM research WHERE bookmark_id = ?").bind(bookmarkId).first()) as Record<string, unknown> | null;
	if (!r) return null;
	return {
		bookmark_id: r.bookmark_id as string,
		text: r.text as string,
		note: (r.note as string) ?? null,
		created_at: r.created_at as string,
		ydin: (r.ydin as string) ?? null,
		nostot: parseNostot(r.nostot_json),
		sanoja: (r.sanoja as number) ?? null,
		kuvia: (r.kuvia as number) ?? null,
		luettu_at: (r.luettu_at as string) ?? null,
	};
}

export type YdinInput = { ydin?: unknown; nostot?: unknown };
export type Ydin = { ydin: string; nostot: [string, string, string] };

/**
 * Ydin ja nostot kulkevat yhdessä: molemmat tai ei kumpaakaan. Palauttaa
 * null, jos kumpaakaan ei annettu, virheen suomeksi tai siivotut arvot.
 */
export function tarkistaYdin(i: YdinInput): { error: string } | Ydin | null {
	if (i.ydin == null && i.nostot == null) return null;
	const siisti = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");
	const ydin = siisti(i.ydin);
	if (!ydin || ydin.length > MAX_YDIN) return { error: `ydin puuttuu tai on yli ${MAX_YDIN} merkkiä` };
	if (!Array.isArray(i.nostot) || i.nostot.length !== 3) return { error: "nostot: anna tasan kolme lausetta taulukkona" };
	const nostot = i.nostot.map(siisti);
	if (nostot.some((n) => !n || n.length > MAX_YDIN)) return { error: `nostot: jokainen lause on 1–${MAX_YDIN} merkkiä` };
	return { ydin, nostot: nostot as [string, string, string] };
}

/**
 * Sanat ilman kuvalohkoja (SVG:n koodi ei ole luettavaa) ja kuvalohkojen
 * määrä. Lukuaika lasketaan sanoista (150 sanaa/min, skillin oma mitta).
 */
export function laskeMitat(text: string): { sanoja: number; kuvia: number } {
	let kuvia = 0;
	const ilman = text.replace(/\r\n?/g, "\n").replace(/^```(?:svg|mermaid)\b[^\n]*\n[\s\S]*?^```[ \t]*$/gm, () => {
		kuvia++;
		return "";
	});
	const sanoja = ilman.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
	return { sanoja, kuvia };
}

/**
 * Pyydä tai peru. Pyyntö ei koske valmista tutkimusta (sen uusiminen on
 * `force`), jottei sama juttu jaettuna uudelleen tyhjennä tehtyä työtä.
 * Palauttaa uuden tilan, tai undefined jos kirjanmerkkiä ei ole.
 */
export async function requestResearch(d1: D1Database, bookmarkId: string, on: boolean, force = false): Promise<ResearchStatus | null | undefined> {
	const row = (await d1.prepare("SELECT research_status FROM bookmarks WHERE id = ?").bind(bookmarkId).first()) as { research_status: string | null } | null;
	if (!row) return undefined;
	const cur = (row.research_status as ResearchStatus | null) ?? null;
	let next: ResearchStatus | null = cur;
	if (on) next = cur === "valmis" && !force ? "valmis" : "pyydetty";
	else if (cur === "pyydetty") next = null;
	if (next !== cur) await d1.prepare("UPDATE bookmarks SET research_status = ? WHERE id = ?").bind(next, bookmarkId).run();
	return next;
}

/**
 * Tallenna tai korvaa; tila valmiiksi. False, jos kirjanmerkkiä ei ole.
 * Uusi teksti nollaa ytimen, nostot ja luettu-merkin, ellei uusia anneta:
 * vanha tiivistelmä ei saa jäädä uuden tekstin päälle.
 */
export async function putResearch(d1: D1Database, bookmarkId: string, text: string, y: Ydin | null = null): Promise<boolean> {
	const exists = await d1.prepare("SELECT 1 FROM bookmarks WHERE id = ?").bind(bookmarkId).first();
	if (!exists) return false;
	const m = laskeMitat(text);
	await d1.batch([
		d1
			.prepare(
				`INSERT INTO research (bookmark_id, text, note, created_at, ydin, nostot_json, sanoja, kuvia, luettu_at) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, NULL)
				 ON CONFLICT(bookmark_id) DO UPDATE SET text = excluded.text, note = NULL, created_at = excluded.created_at,
				   ydin = excluded.ydin, nostot_json = excluded.nostot_json, sanoja = excluded.sanoja, kuvia = excluded.kuvia, luettu_at = NULL`,
			)
			.bind(bookmarkId, text, nowIso(), y?.ydin ?? null, y ? JSON.stringify(y.nostot) : null, m.sanoja, m.kuvia),
		d1.prepare("UPDATE bookmarks SET research_status = 'valmis' WHERE id = ?").bind(bookmarkId),
	]);
	return true;
}

/**
 * Täydennä valmiin tutkimuksen ydin ja nostot (täydennysajo, korjaus). Laskee
 * samalla mitat, jos tutkimus on tallennettu ennen migraatiota 0016.
 * False, jos valmista tutkimusta ei ole.
 */
export async function setYdin(d1: D1Database, bookmarkId: string, y: Ydin): Promise<boolean> {
	const r = (await d1
		.prepare("SELECT r.text FROM research r JOIN bookmarks b ON b.id = r.bookmark_id WHERE r.bookmark_id = ? AND b.research_status = 'valmis' AND r.text != ''")
		.bind(bookmarkId)
		.first()) as { text: string } | null;
	if (!r) return false;
	const m = laskeMitat(r.text);
	await d1.prepare("UPDATE research SET ydin = ?, nostot_json = ?, sanoja = ?, kuvia = ? WHERE bookmark_id = ?").bind(y.ydin, JSON.stringify(y.nostot), m.sanoja, m.kuvia, bookmarkId).run();
	return true;
}

/** Omistajan luettu-merkki. Palauttaa uuden arvon, tai undefined jos tutkimusta ei ole. */
export async function setLuettu(d1: D1Database, bookmarkId: string, luettu: boolean): Promise<string | null | undefined> {
	const at = luettu ? nowIso() : null;
	const r = await d1.prepare("UPDATE research SET luettu_at = ? WHERE bookmark_id = ? AND text != ''").bind(at, bookmarkId).run();
	return r.meta.changes ? at : undefined;
}

// --- Lista: /tutkimukset, etusivun hylly ja täydennysjono ---

export interface TutkimusRivi {
	id: string;
	title: string | null;
	url: string;
	lists: string[];
	rating: number | null;
	media: string | null;
	saved_at: string;
	/** Milloin tutkimus kirjoitettiin. */
	created_at: string;
	ydin: string | null;
	/** Varapolku, kun ydin puuttuu: Mistä on kyse -osion ensimmäinen virke. */
	alku: string | null;
	sanoja: number | null;
	kuvia: number | null;
	luettu_at: string | null;
}

/** Kappaleen ensimmäinen virke ilman markdown-merkkejä, enintään 200 merkkiä. */
export function ensimmainenVirke(raw: string | null): string | null {
	if (!raw) return null;
	// Kuvalohkot (```svg, ```mermaid) pois ennen kuin kappale valitaan. Jos osio
	// alkaa kuvalla, kortin varatekstiksi tuli muuten SVG:n lähdekoodia
	// [havaittu katselmoinnissa 11.12.2026]. Lohko, jonka loppu ei mahdu listan
	// 600 merkin ikkunaan, vie mukanaan kaiken jälkeensä: silloin ei varatekstiä.
	const rivit: string[] = [];
	let lohkossa = false;
	for (const r of raw.replace(/\r\n?/g, "\n").split("\n")) {
		if (r.trimStart().startsWith("```")) lohkossa = !lohkossa;
		else if (!lohkossa) rivit.push(r);
	}
	const kappale = rivit.join("\n").trim().split(/\n\s*\n/)[0].replace(/\n/g, " ");
	const t = kappale
		.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
		.replace(/[*_`]+/g, "")
		.replace(/\s+/g, " ")
		.trim();
	if (!t || t.startsWith("#")) return null;
	// Virke päättyy pisteeseen, jota seuraa iso alkukirjain tai kappaleen loppu;
	// vähintään 20 merkkiä, jottei "Johtopäätös edellä." jää yksin.
	const m = /^(.{20,200}?[.!?])(?=\s+[A-ZÅÄÖ"”(]|\s*$)/.exec(t);
	if (m) return m[1];
	return t.length > 200 ? t.slice(0, 199).trimEnd() + "…" : t;
}

/**
 * Valmiit tutkimukset uusin ensin, ilman tekstiä. SQLite leikkaa varapolun
 * alun itse, joten Worker ei käy tekstejä läpi (10 ms suoritinaikaa).
 */
export async function listTutkimukset(d1: D1Database, opts: { ilmanYdinta?: boolean; limit?: number } = {}): Promise<TutkimusRivi[]> {
	const limit = Math.min(Math.max(Number(opts.limit) || 500, 1), 500);
	const rows = await d1
		.prepare(
			`SELECT b.id, b.title, b.url, b.lists_json, b.rating, b.media, b.saved_at, r.created_at, r.ydin, r.sanoja, r.kuvia, r.luettu_at,
			        CASE WHEN r.ydin IS NULL AND instr(r.text, '## Mistä on kyse') > 0 THEN substr(r.text, instr(r.text, '## Mistä on kyse') + 16, 600) END AS alku
			 FROM research r JOIN bookmarks b ON b.id = r.bookmark_id
			 WHERE b.research_status = 'valmis' AND r.text != '' ${opts.ilmanYdinta ? "AND r.ydin IS NULL" : ""}
			 ORDER BY r.created_at DESC LIMIT ?`,
		)
		.bind(limit)
		.all();
	return (rows.results as Record<string, unknown>[]).map((r) => {
		let lists: string[] = [];
		try {
			const v = JSON.parse(String(r.lists_json ?? "[]"));
			if (Array.isArray(v)) lists = v.filter((x) => typeof x === "string");
		} catch {
			/* tyhjä lista */
		}
		return {
			id: r.id as string,
			title: (r.title as string) ?? null,
			url: r.url as string,
			lists,
			rating: (r.rating as number) ?? null,
			media: (r.media as string) ?? null,
			saved_at: r.saved_at as string,
			created_at: r.created_at as string,
			ydin: (r.ydin as string) ?? null,
			alku: ensimmainenVirke((r.alku as string) ?? null),
			sanoja: (r.sanoja as number) ?? null,
			kuvia: (r.kuvia as number) ?? null,
			luettu_at: (r.luettu_at as string) ?? null,
		};
	});
}

/** Ei onnistunut (sisältöä ei saatu, aihe liian ohut): syy talteen, jono ei ota uudelleen. */
export async function markResearchFailed(d1: D1Database, bookmarkId: string, reason: string): Promise<boolean> {
	const r = await d1.prepare("UPDATE bookmarks SET research_status = 'ei-onnistu' WHERE id = ?").bind(bookmarkId).run();
	if (!r.meta.changes) return false;
	await d1
		.prepare(
			`INSERT INTO research (bookmark_id, text, note, created_at) VALUES (?, '', ?, ?)
			 ON CONFLICT(bookmark_id) DO UPDATE SET note = excluded.note, created_at = excluded.created_at`,
		)
		.bind(bookmarkId, reason.slice(0, 500), nowIso())
		.run();
	return true;
}

// --- Markdown → HTML ---
// Rutiinin kirjoittama markdown on tavallista: otsikot, kappaleet, listat,
// lainaukset, viiva, lihavointi, kursiivi, koodi ja linkit. Kaikki teksti
// escapetaan ensin; linkeistä hyväksytään vain http(s).

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function inline(raw: string): string {
	const codes: string[] = [];
	let s = esc(raw).replace(/`([^`]+)`/g, (_, c: string) => {
		codes.push(`<code>${c}</code>`);
		return `\u0000${codes.length - 1}\u0000`;
	});
	s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, t: string, u: string) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`);
	// Sisäiset linkit toiseen konseptiin tai tutkimukseen (7.12.2026): vain
	// nämä kaksi polkua ja id:n merkit, joten linkki ei voi viedä muualle.
	s = s.replace(/\[([^\]]+)\]\((\/(?:konsepti|tutkimus)\/[A-Za-z0-9]{6,40})\)/g, (_, t: string, u: string) => `<a href="${u}">${t}</a>`);
	s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
	s = s.replace(/(^|[^*\w])\*([^*\s][^*]*)\*(?!\w)/g, "$1<em>$2</em>");
	// Paljas osoite linkiksi; lauseen loppumerkki jää linkin ulkopuolelle.
	s = s.replace(/(^|[\s(])(https?:\/\/[^\s<)]*[^\s<).,;:!?])/g, (_, pre: string, u: string) => `${pre}<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
	return s.replace(/\u0000(\d+)\u0000/g, (_, i: string) => codes[Number(i)]);
}

// --- Kuvat (1.11.2026) ---
// Tutkimuksessa voi olla 1–5 kuvaa aidattuina lohkoina, kuvateksti
// aloitusrivillä: ```svg Kuvateksti … ``` (oma infograafi, inline-SVG) tai
// ```mermaid Kuvateksti … ``` (kaavio, jonka sivu piirtää Mermaidilla).
// SVG on rutiinin kirjoittamaa, mutta se näytetään myös jaettavassa
// versiossa, joten siitä poistetaan kaikki suoritettava: skriptit,
// tapahtumamääreet, ulkoiset linkit ja foreignObject.
export const MAX_SVG = 80_000;

export function sanitizeSvg(raw: string): string | null {
	let s = raw.trim();
	if (!/^<svg[\s>]/i.test(s) || !/<\/svg>$/i.test(s) || s.length > MAX_SVG) return null;
	s = s.replace(/<(script|foreignObject|iframe|object|embed|style|image|use)\b[\s\S]*?<\/\1\s*>/gi, "");
	s = s.replace(/<(script|foreignObject|iframe|object|embed|style|image|use)\b[^>]*\/?>/gi, "");
	s = s.replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "");
	s = s.replace(/\s(xlink:)?href\s*=\s*("(?!#)[^"]*"|'(?!#)[^']*'|(?!["'#])[^\s>]+)/gi, "");
	s = s.replace(/javascript:/gi, "").replace(/<!--[\s\S]*?-->/g, "");
	return s;
}

// SVG näytetään kuvana (<img src="data:image/svg+xml…">), ei sivuun upotettuna:
// kuvana näytetty SVG ei voi ajaa skriptiä, käsitellä tapahtumia eikä ladata
// mitään, vaikka siivous päästäisi jotain läpi (auditointi 7.11.2026). Kuvan
// sisällä sivun CSS-muuttujat eivät toimi, joten --k-*-värit korvataan tässä
// paletin arvoilla: vaalea ja tumma versio <picture>-elementissä, tulosteeseen
// vain vaalea. Arvot tulevat teemasta (teema.ts: --fg, --mut, --line, --card,
// --soft, --acc), jotta kuva ja sivu eivät voi ajautua erilleen (11.12.2026:
// kuvissa oli vielä sininen, kun sivu oli jo havunvihreä).
const kuvaPaletti = (v: (typeof VARIT)["vaalea"], r: string): Record<string, string> => ({ fg: v.fg, mut: v.mut, line: v.line, bg: v.card, soft: v.soft, acc: v.acc, r });
const PALETTI: Record<"vaalea" | "tumma", Record<string, string>> = {
	vaalea: kuvaPaletti(VARIT.vaalea, "#b8420e"),
	tumma: kuvaPaletti(VARIT.tumma, "#f08a52"),
};

function svgKuvaksi(svg: string, p: Record<string, string>): string {
	let s = svg.replace(/var\(\s*--k-([a-z]+)\s*(?:,[^)]*)?\)/gi, (m, k: string) => p[k.toLowerCase()] ?? m).replace(/currentColor/g, p.fg);
	// Itsenäinen SVG-dokumentti vaatii nimiavaruudet (inline-SVG ei).
	if (!/^<svg[^>]*\sxmlns\s*=/i.test(s)) s = s.replace(/^<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
	if (/xlink:/i.test(s) && !/^<svg[^>]*\sxmlns:xlink\s*=/i.test(s)) s = s.replace(/^<svg/i, '<svg xmlns:xlink="http://www.w3.org/1999/xlink"');
	s = s.replace(/&nbsp;/g, "&#160;");
	const b = new TextEncoder().encode(s);
	let bin = "";
	for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode(...b.subarray(i, i + 0x8000));
	return "data:image/svg+xml;base64," + btoa(bin);
}

export type RenderOptions = { /** Tuloste ja jaettava PDF: vain vaalea paletti. */ vainVaalea?: boolean };

function figure(kind: string, caption: string, body: string, opts: RenderOptions = {}): string {
	const cap = caption ? `<figcaption>${inline(caption)}</figcaption>` : "";
	if (kind === "mermaid") return `<figure class="kuva"><pre class="mermaid">${esc(body)}</pre>${cap}</figure>`;
	const svg = sanitizeSvg(body);
	if (!svg) return "";
	// Leveä kaavio (viewBox yli 600) vierii mobiilissa sivuttain, ettei teksti kutistu lukukelvottomaksi.
	const w = Number(/viewBox\s*=\s*["'][\d.\s-]+?\s([\d.]+)\s+[\d.]+["']/i.exec(svg)?.[1] ?? 0);
	const alt = esc(caption || "Kuva");
	const tumma = opts.vainVaalea ? "" : `<source media="(prefers-color-scheme: dark)" srcset="${svgKuvaksi(svg, PALETTI.tumma)}">`;
	return `<figure class="kuva"><div class="sv${w > 600 ? " leve" : ""}"><picture>${tumma}<img src="${svgKuvaksi(svg, PALETTI.vaalea)}" alt="${alt}" loading="lazy"></picture></div>${cap}</figure>`;
}

export function renderMarkdown(md: string, opts: RenderOptions = {}): string {
	const out: string[] = [];
	const lines = md.replace(/\r\n?/g, "\n").split("\n");
	let para: string[] = [];
	let list: { tag: "ul" | "ol"; items: string[] } | null = null;
	let quote: string[] = [];
	const flushPara = () => {
		if (para.length) out.push(`<p>${inline(para.join(" "))}</p>`);
		para = [];
	};
	const flushList = () => {
		if (list) out.push(`<${list.tag}>${list.items.map((i) => `<li>${i}</li>`).join("")}</${list.tag}>`);
		list = null;
	};
	const flushQuote = () => {
		if (quote.length) out.push(`<blockquote>${inline(quote.join(" "))}</blockquote>`);
		quote = [];
	};
	const flushAll = () => {
		flushPara();
		flushList();
		flushQuote();
	};
	let fence: { kind: string; caption: string; body: string[] } | null = null;
	for (const raw of lines) {
		const line = raw.replace(/\s+$/, "");
		const t = line.trim();
		if (fence) {
			if (/^```\s*$/.test(t)) {
				out.push(figure(fence.kind, fence.caption, fence.body.join("\n"), opts));
				fence = null;
			} else fence.body.push(line);
			continue;
		}
		const f = /^```(svg|mermaid)\b\s*(.*)$/.exec(t);
		if (f) {
			flushAll();
			fence = { kind: f[1], caption: f[2].trim(), body: [] };
			continue;
		}
		if (!t) {
			flushAll();
			continue;
		}
		const h = /^(#{1,4})\s+(.+)$/.exec(t);
		if (h) {
			flushAll();
			const n = Math.min(4, Math.max(2, h[1].length)); // # ja ## → h2: sivun h1 on tallennuksen otsikko
			out.push(`<h${n}>${inline(h[2])}</h${n}>`);
			continue;
		}
		if (/^(-{3,}|\*{3,})$/.test(t)) {
			flushAll();
			out.push("<hr>");
			continue;
		}
		if (t.startsWith(">")) {
			flushPara();
			flushList();
			quote.push(t.replace(/^>\s?/, ""));
			continue;
		}
		const ul = /^[-*]\s+(.+)$/.exec(t);
		const ol = /^\d+[.)]\s+(.+)$/.exec(t);
		const indented = /^\s{2,}/.test(line);
		if (ul || ol) {
			flushPara();
			flushQuote();
			const tag = ul ? "ul" : "ol";
			const text = inline((ul ?? ol)![1]);
			const cur = list as { tag: "ul" | "ol"; items: string[] } | null;
			if (indented && cur && cur.items.length) {
				// Sisennetty kohta: alalista edellisen kohdan sisään.
				const last = cur.items.length - 1;
				const sub = cur.items[last].match(/<(ul|ol)>(.*)<\/\1>$/);
				cur.items[last] = sub ? cur.items[last].replace(/<\/(ul|ol)>$/, `<li>${text}</li></$1>`) : `${cur.items[last]}<${tag}><li>${text}</li></${tag}>`;
				continue;
			}
			if (!cur || cur.tag !== tag) {
				flushList();
				list = { tag, items: [] };
			}
			list!.items.push(text);
			continue;
		}
		if (list && indented) {
			// Listakohdan jatkorivi.
			const cur = list as { tag: "ul" | "ol"; items: string[] };
			cur.items[cur.items.length - 1] += " " + inline(t);
			continue;
		}
		flushList();
		flushQuote();
		para.push(t);
	}
	flushAll();
	return out.join("\n");
}

// --- Jaettava versio ---
// Omistajan omat yhteydet (tallennukset, oma työ) kirjoitetaan sapluunassa
// listakohtiin, jotka alkavat näillä lihavoiduilla nimillä. Jaettavasta
// versiosta ne jätetään pois kokonaan jatkoriveineen (skills/lukupino-tutki).
export const PERSONAL_LABELS = ["Lukupinossasi jo", "Omassa työssäsi"];

export function stripPersonal(md: string): string {
	const out: string[] = [];
	let skipping = false;
	const personal = (t: string) => PERSONAL_LABELS.some((l) => t.replace(/^[-*]\s+/, "").startsWith(`**${l}`));
	for (const line of md.replace(/\r\n?/g, "\n").split("\n")) {
		const t = line.trim();
		if (personal(t)) {
			skipping = true;
			continue;
		}
		if (skipping) {
			// Jatkorivi: sisennetty rivi tai saman kappaleen jatko ilman uutta listakohtaa.
			const newItem = /^([-*]|\d+[.)])\s+/.test(t) && !/^\s{2,}/.test(line);
			if (t && !newItem && !t.startsWith("#")) continue;
			skipping = false;
		}
		out.push(line);
	}
	return out.join("\n");
}
