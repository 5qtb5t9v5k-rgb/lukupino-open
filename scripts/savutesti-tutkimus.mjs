#!/usr/bin/env node
// Savutesti tutkimusten rajapinnalle (11.12.2026): ydin, kolme nostoa, mitat,
// lista ja luettu-merkki. Ajetaan paikallista palvelinta vasten; muu osoite
// kuin localhost hylätään (scripts/kuvakaappaukset/yhteinen.mjs).
//
//   npx wrangler d1 migrations apply DB --local
//   npx wrangler dev --local --port 8788      (omaan päätteeseen)
//   node scripts/savutesti-tutkimus.mjs            kaikki ryhmät
//   node scripts/savutesti-tutkimus.mjs rest ui    vain nämä (rest, ui, sivu, korvaus, selain)
//
// Ryhmä selain avaa tutkimussivun, etusivun, kirjaston ja /tutkimukset-sivun
// Chromiumissa (Playwright, sama kuin scripts/kuvakaappaukset/) ja painaa nappeja.
//
// Testi luo oman tallennuksensa ja poistaa sen lopuksi.

import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { OSOITE, devVars, istuntoEvaste, pyynto, tarkistaPalvelin } from "./kuvakaappaukset/yhteinen.mjs";

const vars = devVars();
const evaste = istuntoEvaste(vars);
const api = (p, o) => pyynto(vars, p, o);
const ui = (p, o = {}) => pyynto(vars, p, { ...o, evaste });

/** Pyyntö, jonka odotetaan epäonnistuvan: palauttaa tilakoodin ja rungon. */
async function raaka(polku, { method = "GET", body, kirjautunut = false, bearer = true } = {}) {
	const headers = { "User-Agent": "lukupino-agent/1.0", Accept: "application/json" };
	if (kirjautunut) headers.Cookie = `${evaste.name}=${evaste.value}`;
	else if (bearer) headers.Authorization = `Bearer ${vars.CAPTURE_TOKEN}`;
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

const SVG = '```svg **Kuva 1.** Testikuva.\n<svg viewBox="0 0 10 10" xmlns="http://www.w3.org/2000/svg"><text>yksi kaksi kolme neljä viisi kuusi seitsemän kahdeksan</text></svg>\n```';
const TEKSTI = `*Lähde: testi. Tutkittu tänään.*

## Mistä on kyse

Ensimmäinen virke kertoo **asian** [linkillä](https://example.com/a). Toinen virke jatkaa siitä.

${SVG}

## Lähteet

- https://example.com/a
`;
const NOSTOT = ["Pääväite on tämä.", "Mekanismi on tämä.", "Varaus on tämä."];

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
const url = `https://example.com/savutesti-tutkimus-${Date.now()}`;
const toinenUrl = url + "-b";
await api("/api/import", { method: "POST", body: { bookmarks: [{ url, title: "Savutesti: tutkimus" }, { url: toinenUrl, title: "Savutesti: ei tutkimusta" }] } });
const vienti = await api("/api/export");
const id = vienti.bookmarks.find((b) => b.url === url)?.id;
const toinen = vienti.bookmarks.find((b) => b.url === toinenUrl)?.id;
assert.ok(id && toinen, "testitallennukset syntyivät");
const hae = async () => api(`/api/research/${id}`);
const rivi = async (q = "") => (await api("/api/research" + q)).tutkimukset.find((t) => t.id === id);

try {
	ryhma("rest", "Tieto ja REST");
	await testi("teksti ilman ydintä: ydin null, mitat lasketaan ilman kuvalohkoa", async () => {
		const r = await api("/api/research", { method: "POST", body: { id, text: TEKSTI } });
		assert.equal(r.research_status, "valmis");
		const t = await hae();
		assert.equal(t.ydin, null);
		assert.equal(t.nostot, null);
		assert.equal(t.kuvia, 1);
		// Leipätekstissä on 20 sanaa; SVG:n kahdeksan sanaa ja kuvateksti eivät kuulu mukaan.
		assert.ok(t.sanoja >= 15 && t.sanoja <= 24, `sanoja ${t.sanoja}`);
	});
	await testi("lista: rivi ilman tekstiä, alku = Mistä on kyse -osion ensimmäinen virke", async () => {
		const t = await rivi();
		assert.ok(t, "rivi löytyy");
		assert.equal(t.text, undefined);
		assert.equal(t.alku, "Ensimmäinen virke kertoo asian linkillä.");
		assert.ok((await rivi("?ilman=ydin")), "näkyy täydennysjonossa");
	});
	await testi("lista: kuvalla alkava Mistä on kyse → alku on leipätekstin virke, ei koskaan kuvan lähdekoodia", async () => {
		try {
			// Kuva ensin, virke sen jälkeen: kortin varateksti on virke.
			await api("/api/research", { method: "POST", body: { id, text: TEKSTI.replace("Ensimmäinen virke", SVG + "\n\nEnsimmäinen virke") } });
			assert.equal((await rivi()).alku, "Ensimmäinen virke kertoo asian linkillä.");
			// Pitkä kuva ei mahdu listan 600 merkin ikkunaan: mieluummin ei varatekstiä kuin SVG:n lähdekoodia.
			const pitka = SVG.replace("<text>", "<text>" + "piste ".repeat(120));
			await api("/api/research", { method: "POST", body: { id, text: TEKSTI.replace("Ensimmäinen virke", pitka + "\n\nEnsimmäinen virke") } });
			assert.equal((await rivi()).alku, null);
		} finally {
			await api("/api/research", { method: "POST", body: { id, text: TEKSTI } });
		}
	});
	await testi("virheellinen ydin tai nostot → 400, mitään ei tallennu", async () => {
		for (const body of [
			{ id, ydin: "Y.", nostot: ["a", "b"] },
			{ id, ydin: "x".repeat(241), nostot: NOSTOT },
			{ id, ydin: "Y." },
			{ id, nostot: NOSTOT },
			{ id, ydin: "Y.", nostot: "abc" },
			{ id, ydin: "Y.", nostot: ["a", "b", "x".repeat(241)] },
			{ id, ydin: "Y.", nostot: ["a", "", "c"] },
		]) {
			const r = await raaka("/api/research", { method: "POST", body });
			assert.equal(r.status, 400, JSON.stringify(body).slice(0, 60));
			assert.equal(typeof r.data.error, "string");
		}
		assert.equal((await hae()).ydin, null);
	});
	await testi("täydennys ilman tekstiä: ydin ja kolme nostoa tallentuvat, teksti säilyy", async () => {
		const r = await api("/api/research", { method: "POST", body: { id, ydin: "  Ydin yhdellä lauseella.  ", nostot: NOSTOT } });
		assert.equal(r.research_status, "valmis");
		const t = await hae();
		assert.equal(t.ydin, "Ydin yhdellä lauseella.");
		assert.deepEqual(t.nostot, NOSTOT);
		assert.ok(t.text.includes("## Mistä on kyse"));
		assert.equal(await rivi("?ilman=ydin"), undefined);
		const l = await rivi();
		assert.equal(l.ydin, "Ydin yhdellä lauseella.");
		assert.equal(l.alku, null);
	});
	await testi("täydennys tallennukselle, jolla ei ole tutkimusta → 404", async () => {
		const r = await raaka("/api/research", { method: "POST", body: { id: toinen, ydin: "Y.", nostot: NOSTOT } });
		assert.equal(r.status, 404);
		assert.equal((await raaka(`/api/research/${toinen}`)).status, 404);
	});

	ryhma("ui", "UI-reitit");
	await testi("/ui/tutkimukset: rivi ja jonon koko, ilman evästettä ei dataa", async () => {
		const d = await ui("/ui/tutkimukset");
		assert.equal(typeof d.jonossa, "number");
		const t = d.tutkimukset.find((x) => x.id === id);
		assert.equal(t.ydin, "Ydin yhdellä lauseella.");
		assert.equal(t.kuvia, 1);
		assert.ok(Array.isArray(t.lists));
		const r = await raaka("/ui/tutkimukset", { bearer: false });
		assert.equal(r.status, 401);
	});
	await testi("/ui/research/:id: ydin, nostot, mitat ja listat sivulle", async () => {
		const d = await ui(`/ui/research/${id}`);
		assert.equal(d.ydin, "Ydin yhdellä lauseella.");
		assert.deepEqual(d.nostot, NOSTOT);
		assert.equal(d.kuvia, 1);
		assert.ok(d.sanoja > 0);
		assert.equal(d.luettu_at, null);
		assert.ok(Array.isArray(d.bookmark.lists));
	});
	await testi("luettu-merkki: vain omistajan istunnolla, peruttavissa", async () => {
		const a = await ui(`/ui/research/${id}/luettu`, { method: "POST", body: { luettu: true } });
		assert.match(a.luettu_at, /^\d{4}-\d{2}-\d{2}T/);
		assert.equal((await ui("/ui/tutkimukset")).tutkimukset.find((x) => x.id === id).luettu_at, a.luettu_at);
		// /api ei tunne kenttää: pyyntö hylätään eikä merkki muutu.
		const r = await raaka("/api/research", { method: "POST", body: { id, luettu: false } });
		assert.equal(r.status, 400);
		assert.equal((await ui(`/ui/research/${id}`)).luettu_at, a.luettu_at);
		const b = await ui(`/ui/research/${id}/luettu`, { method: "POST", body: { luettu: false } });
		assert.equal(b.luettu_at, null);
		assert.equal((await raaka(`/ui/research/${toinen}/luettu`, { method: "POST", body: { luettu: true }, kirjautunut: true })).status, 404);
	});
	ryhma("sivu", "Sivu");
	await testi("sivu /tutkimukset: kirjautuneena sivu, muuten kirjautumissivu", async () => {
		const a = await raaka("/tutkimukset", { kirjautunut: true });
		assert.equal(a.status, 200);
		assert.ok(String(a.data).includes("<h1>Tutkimukset</h1>"));
		const b = await raaka("/tutkimukset", { bearer: false });
		assert.ok(String(b.data).includes("Kirjaudu GitHubilla"));
	});

	ryhma("korvaus", "Tekstin korvaus");
	await testi("uusi teksti nollaa ytimen, nostot ja luettu-merkin", async () => {
		await ui(`/ui/research/${id}/luettu`, { method: "POST", body: { luettu: true } });
		await api("/api/research", { method: "POST", body: { id, text: "## Mistä on kyse\n\nUusi teksti ilman kuvia." } });
		const t = await hae();
		assert.equal(t.ydin, null);
		assert.equal(t.nostot, null);
		assert.equal(t.luettu_at, null);
		assert.equal(t.kuvia, 0);
	});
	await testi("teksti, ydin ja nostot samalla pyynnöllä", async () => {
		await api("/api/research", { method: "POST", body: { id, text: TEKSTI, ydin: "Uusi ydin.", nostot: NOSTOT } });
		const t = await hae();
		assert.equal(t.ydin, "Uusi ydin.");
		assert.deepEqual(t.nostot, NOSTOT);
		assert.equal(t.kuvia, 1);
	});
	ryhma("selain", "Tutkimussivu selaimessa");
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
			const avaa = async () => {
				await sivu.goto(`${OSOITE}/tutkimus/${id}`, { waitUntil: "domcontentloaded" });
				await sivu.waitForSelector("#tx h2");
			};
			await api("/api/research", { method: "POST", body: { id, text: TEKSTI, ydin: "Ydin <b>lihavoimatta</b> & ehjänä.", nostot: NOSTOT } });
			await avaa();
			await testi("ydin ingressinä ja Kolmessa lauseessa -laatikko ennen tekstiä", async () => {
				assert.equal(await sivu.locator("p.yd").textContent(), "Ydin <b>lihavoimatta</b> & ehjänä.");
				assert.equal(await sivu.locator("p.yd b").count(), 0, "ydin ei saa tulkita HTML:ää");
				assert.equal(await sivu.locator("section.k3 h2").textContent(), "Kolmessa lauseessa");
				assert.deepEqual(await sivu.locator("section.k3 ol li").allTextContents(), NOSTOT);
				// Laatikko on tekstin ulkopuolella, jotta poimintojen korostus ei osu siihen.
				assert.equal(await sivu.locator("#tx section.k3").count(), 0);
				assert.ok(await sivu.evaluate(() => document.querySelector("section.k3").compareDocumentPosition(document.querySelector("#tx")) & Node.DOCUMENT_POSITION_FOLLOWING));
			});
			await testi("yläviite vie Tutkimukset-sivulle ja tietorivillä on lukuaika ja kuvat", async () => {
				assert.equal(await sivu.locator(".tu .ey a").getAttribute("href"), "/tutkimukset");
				assert.match(await sivu.locator(".tu .meta").textContent(), /1 min · 1 kuva/);
			});
			await testi("Merkitse luetuksi tallentuu, näkyy uudelleenlatauksen jälkeen ja on peruttavissa", async () => {
				await sivu.locator(".lu button", { hasText: "Merkitse luetuksi" }).click();
				await sivu.waitForSelector(".lu .ok");
				assert.match(await sivu.locator(".lu .ok").textContent(), /^✓ Luettu \d{1,2}\.\d{1,2}\.$/);
				assert.match((await ui(`/ui/research/${id}`)).luettu_at, /^\d{4}-/);
				await avaa();
				assert.equal(await sivu.locator(".lu .ok").count(), 1);
				await sivu.locator(".lu button", { hasText: "peru" }).click();
				await sivu.waitForSelector(".lu button:has-text('Merkitse luetuksi')");
				assert.equal((await ui(`/ui/research/${id}`)).luettu_at, null);
			});
			await testi("tallennuksen epäonnistuessa nappi palaa ja käyttäjä saa ilmoituksen", async () => {
				await sivu.route("**/ui/research/*/luettu", (r) => r.fulfill({ status: 500, body: "{}" }));
				await sivu.locator(".lu button", { hasText: "Merkitse luetuksi" }).click();
				await sivu.waitForSelector("#toast.show");
				assert.equal(await sivu.locator("#toast").textContent(), "Merkintä ei tallentunut");
				assert.equal(await sivu.locator(".lu .ok").count(), 0);
				await sivu.unroute("**/ui/research/*/luettu");
			});
			await testi("tutkimus ilman ydintä: ei ingressiä eikä laatikkoa, luettu-nappi silti", async () => {
				await api("/api/research", { method: "POST", body: { id, text: TEKSTI } });
				await avaa();
				assert.equal(await sivu.locator("p.yd").count(), 0);
				assert.equal(await sivu.locator("section.k3").count(), 0);
				assert.equal(await sivu.locator(".lu button").count(), 1);
			});
			await testi("tallennus ilman tutkimusta: ei luettu-nappia", async () => {
				await sivu.goto(`${OSOITE}/tutkimus/${toinen}`, { waitUntil: "domcontentloaded" });
				await sivu.waitForSelector("#tx .box");
				assert.equal(await sivu.locator(".lu").count(), 0);
			});
			// Etusivu ja /tutkimukset: tässä kohtaa tutkimuksella ei ole ydintä eikä tallennuksella listaa.
			const kortinTila = (valitsin) => sivu.evaluate((v) => {
				const a = document.querySelector(v);
				return a && {
					alku: a.querySelector(".tky.alku")?.textContent ?? null,
					aihe: a.querySelector(".tka")?.textContent ?? null,
					display: getComputedStyle(a).display,
					kansi: a.querySelector(".tkk")?.getBoundingClientRect().width ?? 0,
					leveaSivu: document.documentElement.scrollWidth > document.documentElement.clientWidth,
				};
			}, valitsin);
			const odotettuKortti = { alku: "Ensimmäinen virke kertoo asian linkillä.", aihe: "Tutkimus", display: "grid", kansi: 64, leveaSivu: false };
			try {
				await ui(`/ui/bookmark/${toinen}/research`, { method: "POST", body: { request: true } });
				// Lista on Kirjastossa (11.12.2026); hyllyt jäivät etusivulle.
				await sivu.goto(`${OSOITE}/kirjasto`, { waitUntil: "domcontentloaded" });
				await sivu.waitForSelector(`.ft[data-id="${toinen}"]`);
				await testi("kirjasto: Tutkittavana-nappi on samanlainen nappi kuin viereiset", async () => {
					const n = await sivu.evaluate((bid) => {
						const ft = document.querySelector(`.ft[data-id="${bid}"]`);
						const mitta = (b) => ({ teksti: b.textContent, display: getComputedStyle(b).display, korkeus: b.offsetHeight, alareuna: getComputedStyle(b).borderBottomStyle });
						const [tutki, kysy] = ft.querySelectorAll("button.q");
						return { tutki: mitta(tutki), kysy: mitta(kysy) };
					}, toinen);
					assert.equal(n.tutki.teksti, "Tutkittavana");
					assert.equal(n.kysy.teksti, "Kysy");
					assert.deepEqual({ ...n.tutki, teksti: "" }, { ...n.kysy, teksti: "" });
				});
				await testi("etusivu: hyllyn kortti ilman ydintä näyttää tekstin alun, listaton aiheena Tutkimus", async () => {
					await sivu.goto(`${OSOITE}/`, { waitUntil: "domcontentloaded" });
					await sivu.waitForSelector(`#hylly a[href="/tutkimus/${id}"]`);
					assert.deepEqual(await kortinTila(`#hylly a[href="/tutkimus/${id}"]`), odotettuKortti);
				});
			} finally {
				await ui(`/ui/bookmark/${toinen}/research`, { method: "POST", body: { request: false } });
			}
			await testi("/tutkimukset: sama kortti kuukausiotsikon alla", async () => {
				await sivu.goto(`${OSOITE}/tutkimukset`, { waitUntil: "domcontentloaded" });
				await sivu.waitForSelector(`#lista a[href="/tutkimus/${id}"]`);
				assert.deepEqual(await kortinTila(`#lista a[href="/tutkimus/${id}"]`), odotettuKortti);
				assert.ok(await sivu.locator("#lista h2.kk").count() >= 1);
			});
			await testi("sivuilla ei skriptivirheitä", async () => assert.deepEqual(virheet, []));
		} finally {
			await selain.close();
		}
	}
} finally {
	for (const x of [id, toinen]) await ui(`/ui/bookmark/${x}/delete`, { method: "POST" }).catch(() => {});
}
console.log(process.exitCode ? "\nEPÄONNISTUI" : `\nOK: ${ok} testiä`);
