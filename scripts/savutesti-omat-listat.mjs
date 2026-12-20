#!/usr/bin/env node
// Savutesti omille listoille (20.12.2026): tieto ja REST, sivun data ja
// sivu selaimessa. Ajetaan paikallista palvelinta vasten; muu osoite kuin
// localhost hylätään (scripts/kuvakaappaukset/yhteinen.mjs).
//
//   npx wrangler d1 migrations apply DB --local
//   npx wrangler dev --local --port 8788      (omaan päätteeseen)
//   LUKUPINO_URL=http://localhost:8788 node scripts/savutesti-omat-listat.mjs          kaikki ryhmät
//   LUKUPINO_URL=http://localhost:8788 node scripts/savutesti-omat-listat.mjs rest     vain nämä (rest, ui, selain)
//
// MCP-työkalut eivät rekisteröidy paikallisesti (AGENTS.md), joten logiikka
// testataan REST:in kautta: MCP ja REST kutsuvat samaa moduulia
// (src/omatlistat.ts).
//
// Testi luo omat tallennuksensa ja listansa ja poistaa ne lopuksi.

import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { OSOITE, devVars, istuntoEvaste, pyynto, tarkistaPalvelin } from "./kuvakaappaukset/yhteinen.mjs";

const vars = devVars();
const evaste = istuntoEvaste(vars);
const api = (p, o) => pyynto(vars, p, o);
const ui = (p, o = {}) => pyynto(vars, p, { ...o, evaste });

/** Pyyntö, jonka tila tarkistetaan itse: palauttaa tilakoodin ja rungon. */
async function raaka(polku, { method = "GET", body, kirjautunut = false, token = vars.CAPTURE_TOKEN } = {}) {
	const headers = { "User-Agent": "lukupino-agent/1.0", Accept: "application/json" };
	if (kirjautunut) headers.Cookie = `${evaste.name}=${evaste.value}`;
	else if (token) headers.Authorization = `Bearer ${token}`;
	if (body !== undefined) headers["Content-Type"] = "application/json";
	const r = await fetch(OSOITE + polku, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), redirect: "manual" });
	const t = await r.text();
	let data = t;
	try {
		data = JSON.parse(t);
	} catch {
		/* ei JSONia */
	}
	return { status: r.status, data };
}

let ok = 0;
const vain = process.argv.slice(2);
let ohita = false;
function ryhma(avain, otsikko) {
	ohita = vain.length > 0 && !vain.includes(avain);
	if (!ohita) console.log(otsikko);
}
async function testi(nimi, fn) {
	if (ohita) return;
	try {
		await fn();
		ok++;
		console.log("  ✓ " + nimi);
	} catch (e) {
		console.error("  ✗ " + nimi + "\n    " + String(e.message).split("\n").join("\n    "));
		process.exitCode = 1;
	}
}

await tarkistaPalvelin();
const ts = Date.now();
const POHJA = `https://example.com/savutesti-omat-listat-${ts}`;
const HAKUSANA = `olhaku${ts}`;
const SUURISANA = `olsuuri${ts}`;
const NIMI = `Savutesti Ä ${ts}`;
const NIMI_PIENI = `savutesti ä ${ts}`;
const HAKULISTA = `Savutesti haku ${ts}`;
const TYHJA = `Savutesti tyhjä ${ts}`;
const SUURI = `Savutesti suuri ${ts}`;
const SIVULISTA = `Savutesti <b>x</b> ${ts}`;
const PODCAST_URL = `https://open.spotify.com/episode/savutesti${ts}`;
const PITKA = "Pitkäsanainenotsikko".repeat(8);
const TEKSTITON = `Savutesti tekstitön ${ts}`;
const OTE = "Tämä on savutestin oma lähdeteksti. ".repeat(8);
const luodutListat = [NIMI, HAKULISTA, TYHJA, SUURI, SIVULISTA, TEKSTITON];

/** Tuo tallennukset ja palauttaa niiden id:t samassa järjestyksessä. */
async function tuo(rivit) {
	await api("/api/import", { method: "POST", body: { bookmarks: rivit } });
	const kaikki = (await api("/api/export")).bookmarks;
	return rivit.map((r) => {
		const b = kaikki.find((x) => x.url === r.url);
		assert.ok(b, "tallennus syntyi: " + r.url);
		return b.id;
	});
}
const pv = (d) => `2026-0${d}-15T10:00:00.000Z`;
const [b1, b2, b3] = await tuo([1, 2, 3].map((i) => ({ url: `${POHJA}-b${i}`, title: `Savutesti omat listat ${i}`, saved_at: pv(i) })));
// Hakuosumat tallennetaan tarkoituksella sekaisin: lista järjestää ne tallennusajan mukaan.
const [h3, h1, h2] = await tuo([3, 1, 2].map((i) => ({ url: `${POHJA}-h${i}`, title: `Hakuosuma ${HAKUSANA} ${i}`, saved_at: pv(i) })));
const kaikkiIdt = [b1, b2, b3, h1, h2, h3];

const rivit = async (nimi) => (await api("/api/omalistat/rivit?nimi=" + encodeURIComponent(nimi))).rivit.map((r) => r.id);
const lisaa = (body, o = {}) => raaka("/api/omalistat/lisaa", { method: "POST", body, ...o });
const listat = async () => (await api("/api/omalistat")).listat;

try {
	ryhma("rest", "Tieto ja REST");
	await testi("lisäys tunnisteilla luo listan ja säilyttää järjestyksen", async () => {
		const r = await lisaa({ nimi: NIMI, ids: [b2, b1] });
		assert.equal(r.status, 200, JSON.stringify(r.data));
		assert.equal(r.data.lisatty, 2);
		assert.equal(r.data.lista.nimi, NIMI);
		assert.equal(typeof r.data.message, "string");
		assert.deepEqual(await rivit(NIMI), [b2, b1]);
	});
	await testi("sama nimi eri kirjainkoolla on sama lista", async () => {
		const ennen = (await listat()).find((l) => l.nimi === NIMI);
		const r = await lisaa({ nimi: NIMI_PIENI, ids: [b3] });
		assert.equal(r.status, 200, JSON.stringify(r.data));
		assert.equal(r.data.lista.id, ennen.id);
		assert.equal(r.data.lista.maara, 3);
		assert.equal((await listat()).filter((l) => l.id === ennen.id).length, 1);
		assert.deepEqual(await rivit(NIMI_PIENI), [b2, b1, b3]);
	});
	await testi("jo listalla olevat ohitetaan ja tuntemattomat kerrotaan", async () => {
		const r = await lisaa({ nimi: NIMI, ids: [b1, "eiole0000000", b1] });
		assert.equal(r.status, 200, JSON.stringify(r.data));
		assert.equal(r.data.lisatty, 0);
		assert.equal(r.data.ohitettu, 1);
		assert.deepEqual(r.data.puuttuvat, ["eiole0000000"]);
		assert.deepEqual(await rivit(NIMI), [b2, b1, b3]);
	});
	await testi("hakuehto lisää osumat vanhimmasta uusimpaan", async () => {
		const r = await lisaa({ nimi: HAKULISTA, haku: HAKUSANA });
		assert.equal(r.status, 200, JSON.stringify(r.data));
		assert.equal(r.data.lisatty, 3);
		assert.deepEqual(await rivit(HAKULISTA), [h1, h2, h3]);
	});
	await testi("haku ilman osumia ei luo listaa", async () => {
		const r = await lisaa({ nimi: TYHJA, haku: `eiosumaa${ts}` });
		assert.equal(r.status, 400, JSON.stringify(r.data));
		assert.match(r.data.message, /ei luotu/);
		assert.ok(!(await listat()).some((l) => l.nimi === TYHJA), "tyhjää listaa ei synny");
		const olemassa = await lisaa({ nimi: HAKULISTA, haku: `eiosumaa${ts}` });
		assert.equal(olemassa.status, 200, JSON.stringify(olemassa.data));
		assert.equal(olemassa.data.lisatty, 0);
	});
	await testi("yli 200 osumaa hylätään eikä mitään lisätä", async () => {
		const suuret = await tuo(Array.from({ length: 201 }, (_, i) => ({ url: `${POHJA}-s${i}`, title: `Suuri ${SUURISANA} ${i}` })));
		kaikkiIdt.push(...suuret);
		const r = await lisaa({ nimi: SUURI, haku: SUURISANA });
		assert.equal(r.status, 400, JSON.stringify(r.data).slice(0, 200));
		assert.match(r.data.message, /200/);
		const t = await lisaa({ nimi: SUURI, ids: suuret });
		assert.equal(t.status, 400, JSON.stringify(t.data).slice(0, 200));
		assert.match(t.data.message, /200/);
		assert.ok(!(await listat()).some((l) => l.nimi === SUURI), "listaa ei synny");
	});
	await testi("virheellinen pyyntö hylätään", async () => {
		for (const body of [
			{ nimi: "", ids: [b1] },
			{ nimi: "   ", ids: [b1] },
			{ nimi: "x".repeat(81), ids: [b1] },
			{ nimi: "Rivin\nvaihto", ids: [b1] },
			{ nimi: NIMI, ids: [b1], haku: HAKUSANA },
			{ nimi: NIMI },
			{ nimi: NIMI, ids: "b1" },
			{ nimi: NIMI, haku: "   " },
		]) {
			const r = await lisaa(body);
			assert.equal(r.status, 400, JSON.stringify(body).slice(0, 80) + " → " + r.status);
			assert.equal(typeof r.data.message, "string");
		}
		assert.deepEqual(await rivit(NIMI), [b2, b1, b3]);
	});
	await testi("siirto vie annettuun kohtaan", async () => {
		const siirra = (body) => raaka("/api/omalistat/siirra", { method: "POST", body });
		let r = await siirra({ nimi: NIMI, id: b3, paikka: 1 });
		assert.equal(r.status, 200, JSON.stringify(r.data));
		assert.deepEqual(r.data.rivit.map((x) => x.id), [b3, b2, b1]);
		assert.deepEqual(r.data.rivit.map((x) => x.paikka), [1, 2, 3]);
		assert.deepEqual(await rivit(NIMI), [b3, b2, b1]);
		r = await siirra({ nimi: NIMI, id: b3, paikka: 99 });
		assert.equal(r.status, 200, JSON.stringify(r.data));
		assert.deepEqual(await rivit(NIMI), [b2, b1, b3]);
		for (const paikka of [0, -1, 1.5, "x"]) assert.equal((await siirra({ nimi: NIMI, id: b3, paikka })).status, 400, "paikka " + paikka);
		assert.equal((await siirra({ nimi: NIMI, id: h1, paikka: 1 })).status, 404, "ei listalla");
		assert.equal((await siirra({ nimi: `eiole ${ts}`, id: b3, paikka: 1 })).status, 404);
		assert.deepEqual(await rivit(NIMI), [b2, b1, b3]);
	});
	await testi("poisto listalta", async () => {
		const r = await raaka("/api/omalistat/poista", { method: "POST", body: { nimi: NIMI, id: b2 } });
		assert.equal(r.status, 200, JSON.stringify(r.data));
		assert.equal(r.data.poistettu, true);
		assert.deepEqual(await rivit(NIMI), [b1, b3]);
		const uudelleen = await raaka("/api/omalistat/poista", { method: "POST", body: { nimi: NIMI, id: b2 } });
		assert.equal(uudelleen.status, 200);
		assert.equal(uudelleen.data.poistettu, false);
		assert.equal((await raaka("/api/omalistat/poista", { method: "POST", body: { nimi: `eiole ${ts}`, id: b1 } })).status, 404);
		assert.equal((await raaka("/api/omalistat/rivit?nimi=" + encodeURIComponent(`eiole ${ts}`))).status, 404);
	});
	await testi("tallennuksen poisto poistaa sen listoilta", async () => {
		await ui(`/ui/bookmark/${b1}/delete`, { method: "POST" });
		assert.deepEqual(await rivit(NIMI), [b3]);
		assert.equal((await listat()).find((l) => l.nimi === NIMI).maara, 1);
	});
	await testi("rutiinin token saa lukea mutta ei muuttaa", async () => {
		assert.ok(vars.ROUTINE_TOKEN, ".dev.vars: ROUTINE_TOKEN puuttuu");
		const token = vars.ROUTINE_TOKEN;
		const luku = await raaka("/api/omalistat", { token });
		assert.equal(luku.status, 200);
		assert.ok(luku.data.listat.some((l) => l.nimi === NIMI));
		assert.equal((await raaka("/api/omalistat/rivit?nimi=" + encodeURIComponent(NIMI), { token })).status, 200);
		for (const [polku, body] of [
			["/api/omalistat/lisaa", { nimi: NIMI, ids: [b2] }],
			["/api/omalistat/poista", { nimi: NIMI, id: b3 }],
			["/api/omalistat/siirra", { nimi: NIMI, id: b3, paikka: 1 }],
			["/api/omalistat/poista-lista", { nimi: NIMI }],
		]) {
			const r = await raaka(polku, { method: "POST", body, token });
			assert.equal(r.status, 403, polku);
			assert.match(r.data.message, /Rutiinin token/);
		}
		assert.deepEqual(await rivit(NIMI), [b3]);
	});
	// Katselmointi 20.12.2026: vartija vertasi raakaa polkua, mutta Hono reitittää
	// dekoodatulla polulla, joten %6F (= o) ohitti rajauksen. Sama koski /api/importia.
	await testi("prosenttikoodattu polku ei ohita rutiinin rajausta", async () => {
		const token = vars.ROUTINE_TOKEN;
		const lista = await raaka("/api/%6Fmalistat/poista-lista", { method: "POST", body: { nimi: `eiole ${ts}` }, token });
		assert.equal(lista.status, 403, "omat listat: " + JSON.stringify(lista.data));
		const tuonti = await raaka("/api/%69mport", { method: "POST", body: { bookmarks: [] }, token });
		assert.equal(tuonti.status, 403, "tuonti: " + JSON.stringify(tuonti.data));
		// Omistajan token pääsee samaan reittiin koodattunakin: rajaus ei estä reititystä.
		assert.equal((await raaka("/api/%6Fmalistat")).status, 200);
	});
	await testi("vienti sisältää omat listat järjestyksessä", async () => {
		const v = (await api("/api/export")).omat_listat;
		assert.ok(Array.isArray(v), "omat_listat puuttuu viennistä");
		assert.deepEqual(v.find((l) => l.nimi === HAKULISTA)?.ids, [h1, h2, h3]);
	});
	await testi("listan poisto ei poista tallennuksia", async () => {
		const r = await raaka("/api/omalistat/poista-lista", { method: "POST", body: { nimi: NIMI_PIENI } });
		assert.equal(r.status, 200, JSON.stringify(r.data));
		assert.equal(r.data.poistettu, true);
		assert.equal((await raaka("/api/omalistat/rivit?nimi=" + encodeURIComponent(NIMI))).status, 404);
		assert.equal((await raaka(`/api/bookmark/${b3}`)).status, 200);
		const toinen = await raaka("/api/omalistat/poista-lista", { method: "POST", body: { nimi: NIMI } });
		assert.equal(toinen.status, 200);
		assert.equal(toinen.data.poistettu, false);
	});

	// Sivun data ja sivu: oma lista, jossa podcast ja artikkeli. Nimessä on
	// HTML:ää, ja artikkelin otsikossa pitkä katkeamaton sana (320 px).
	const sivua = !vain.length || vain.includes("ui") || vain.includes("selain");
	let p, a, t, sivuId, tekstitonId;
	if (sivua) {
		[p, a, t] = await tuo([
			{ url: PODCAST_URL, title: `Savutesti jakso ${ts}`, media: "podcast", saved_at: pv(4) },
			{ url: `${POHJA}-artikkeli`, title: `Artikkeli ${PITKA}`, saved_at: pv(5), excerpt: OTE },
			// Artikkeli, jonka tekstiä ei saatu (maksumuuri): lukunäkymä olisi tyhjä.
			{ url: `${POHJA}-tekstiton`, title: `Tekstitön artikkeli ${ts}`, saved_at: pv(6) },
		]);
		kaikkiIdt.push(p, a, t);
		const r = await lisaa({ nimi: SIVULISTA, ids: [p, a] });
		assert.equal(r.status, 200, JSON.stringify(r.data));
		sivuId = r.data.lista.id;
		const r2 = await lisaa({ nimi: TEKSTITON, ids: [t] });
		assert.equal(r2.status, 200, JSON.stringify(r2.data));
		tekstitonId = r2.data.lista.id;
	}

	ryhma("ui", "Sivun data (/ui) ja kirjautuminen");
	await testi("uloskirjautuneena sivu ja data eivät näy", async () => {
		const s = await raaka(`/omalista/${sivuId}`, { token: "" });
		assert.equal(s.status, 200);
		assert.match(s.data, /Kirjaudu GitHubilla/);
		assert.ok(!s.data.includes(String(ts)), "listan nimi ei saa näkyä");
		assert.equal((await raaka(`/ui/omalista/${sivuId}`, { token: "" })).status, 401);
		assert.equal((await raaka("/ui/omalistat", { token: "" })).status, 401);
		// Bearer ei avaa istuntoreittejä.
		assert.equal((await raaka("/ui/omalistat")).status, 401);
	});
	await testi("istunnolla listat ja rivit järjestyksessä", async () => {
		const l = await raaka("/ui/omalistat", { kirjautunut: true });
		assert.equal(l.status, 200);
		const oma = l.data.listat.find((x) => x.id === sivuId);
		assert.equal(oma?.nimi, SIVULISTA);
		assert.equal(oma.maara, 2);
		const r = await raaka(`/ui/omalista/${sivuId}`, { kirjautunut: true });
		assert.equal(r.status, 200);
		assert.equal(r.data.lista.nimi, SIVULISTA);
		assert.deepEqual(
			r.data.rivit.map((x) => [x.paikka, x.id, x.media]),
			[
				[1, p, "podcast"],
				[2, a, "artikkeli"],
			],
		);
		const e = await raaka("/ui/omalista/eiole0000000", { kirjautunut: true });
		assert.equal(e.status, 404);
		assert.ok(e.data.error);
	});

	ryhma("selain", "Kirjasto ja listasivu selaimessa");
	if (!ohita) {
		const { chromium } = createRequire(import.meta.url)("playwright");
		const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: "localhost,127.0.0.1" } : undefined;
		const selain = await chromium.launch({ ...(proxy ? { proxy } : {}) });
		try {
			const ctx = await selain.newContext({ viewport: { width: 390, height: 844 }, locale: "fi-FI", timezoneId: "Europe/Helsinki" });
			await ctx.addCookies([{ ...evaste, domain: new URL(OSOITE).hostname, path: "/", httpOnly: true, secure: false, sameSite: "Lax" }]);
			const sivu = await ctx.newPage();
			sivu.setDefaultTimeout(5000);
			const virheet = [];
			sivu.on("pageerror", (e) => virheet.push(String(e)));
			const linkki = `#omat a[href="/omalista/${sivuId}"]`;
			const avaaLista = async (id = sivuId) => {
				await sivu.goto(`${OSOITE}/omalista/${id}`, { waitUntil: "domcontentloaded" });
				// Tyhjä ol on näkymätön, joten odotetaan valmis-merkkiä eikä näkyvyyttä.
				await sivu.waitForSelector("#ol.valmis", { state: "attached" });
			};

			await testi("Kirjastossa on Omat listat -rivi, joka vie listan sivulle", async () => {
				await sivu.goto(`${OSOITE}/kirjasto`, { waitUntil: "domcontentloaded" });
				await sivu.waitForSelector(linkki);
				assert.ok(await sivu.locator("#omat").isVisible(), "#omat näkyy");
				assert.match(await sivu.locator("#omat").textContent(), /Omat listat/);
				const t = await sivu.locator(linkki).textContent();
				assert.ok(t.includes(SIVULISTA), t);
				assert.equal(await sivu.locator(`${linkki} em`).textContent(), "2");
				await sivu.locator(linkki).click();
				await sivu.waitForURL(`**/omalista/${sivuId}`);
				assert.equal(new URL(sivu.url()).pathname, `/omalista/${sivuId}`);
			});
			await testi("Tänään-sivulla ei ole Omat listat -riviä", async () => {
				await sivu.goto(`${OSOITE}/`, { waitUntil: "networkidle" });
				assert.equal(await sivu.locator("#omat").isVisible(), false);
			});
			await testi("ilman listoja rivi on piilossa", async () => {
				const s2 = await ctx.newPage();
				await s2.route("**/ui/omalistat", (r) => r.fulfill({ json: { listat: [] } }));
				await s2.goto(`${OSOITE}/kirjasto`, { waitUntil: "networkidle" });
				assert.equal(await s2.locator("#omat").isVisible(), false);
				assert.equal(await s2.locator("#omat a").count(), 0);
				await s2.close();
			});
			await testi("listasivu näyttää rivit listan järjestyksessä", async () => {
				await avaaLista();
				const odotus = (await api("/api/omalistat/rivit?nimi=" + encodeURIComponent(SIVULISTA))).rivit.map((x) => x.title);
				assert.deepEqual(await sivu.locator("#ol li .tt").allTextContents(), odotus);
				assert.deepEqual(await sivu.locator("#ol li .nro").allTextContents(), ["1", "2"]);
				assert.match(await sivu.locator("#ala").textContent(), /^2 tallennusta · päivitetty \d{1,2}\.\d{1,2}\.$/);
			});
			await testi("podcast avautuu lähteessä ja artikkeli lukunäkymässä", async () => {
				const [lp, la] = await sivu.locator("#ol li a").all();
				assert.equal(await lp.getAttribute("href"), PODCAST_URL);
				assert.equal(await lp.getAttribute("target"), "_blank");
				assert.equal(await lp.getAttribute("rel"), "noopener");
				assert.equal(await la.getAttribute("href"), `/lue/${a}`);
				assert.equal(await la.getAttribute("target"), null);
			});
			await testi("artikkeli ilman lähdetekstiä avautuu lähteessä", async () => {
				await avaaLista(tekstitonId);
				const l = sivu.locator("#ol li a");
				assert.equal(await l.count(), 1);
				assert.equal(await l.getAttribute("href"), `${POHJA}-tekstiton`);
				assert.equal(await l.getAttribute("target"), "_blank");
			});
			await testi("nimi escapoidaan", async () => {
				await avaaLista();
				assert.equal(await sivu.locator("h1").textContent(), SIVULISTA);
				assert.equal(await sivu.locator("h1 b").count(), 0);
				assert.ok((await sivu.title()).includes(SIVULISTA), "otsikkopalkissa listan nimi");
			});
			await testi("ei vaakavieritystä 320 px:n leveydellä", async () => {
				await sivu.setViewportSize({ width: 320, height: 700 });
				for (const polku of [`/omalista/${sivuId}`, "/kirjasto"]) {
					await sivu.goto(OSOITE + polku, { waitUntil: "networkidle" });
					const [sw, cw] = await sivu.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
					assert.ok(sw <= cw, `${polku}: scrollWidth ${sw} > ${cw}`);
				}
				await sivu.setViewportSize({ width: 390, height: 844 });
			});
			await testi("poistettu tallennus katoaa sivulta", async () => {
				await ui(`/ui/bookmark/${p}/delete`, { method: "POST" });
				await avaaLista();
				assert.equal(await sivu.locator("#ol li").count(), 1);
				assert.match(await sivu.locator("#ala").textContent(), /^1 tallennus · /);
			});
			await testi("tyhjä lista kertoo, miten sen täyttää", async () => {
				await api("/api/omalistat/poista", { method: "POST", body: { nimi: SIVULISTA, id: a } });
				await avaaLista();
				assert.equal(await sivu.locator("#ol li").count(), 0);
				assert.match(await sivu.locator("main").textContent(), /Lista on tyhjä\. Pyydä agenttia viemään tallennuksia listalle\./);
			});
			await testi("tuntematon lista", async () => {
				await avaaLista("eiole0000000");
				assert.match(await sivu.locator("main").textContent(), /Listaa ei löytynyt/);
				assert.equal(await sivu.locator('main a[href="/kirjasto"]').count(), 1);
			});
			await testi("ei JavaScript-virheitä", () => assert.deepEqual(virheet, []));
		} finally {
			await selain.close();
		}
	}
} finally {
	for (const nimi of luodutListat) await raaka("/api/omalistat/poista-lista", { method: "POST", body: { nimi } }).catch(() => {});
	for (const x of kaikkiIdt) await ui(`/ui/bookmark/${x}/delete`, { method: "POST" }).catch(() => {});
}
console.log(process.exitCode ? "\nEPÄONNISTUI" : `\nOK: ${ok} testiä`);
