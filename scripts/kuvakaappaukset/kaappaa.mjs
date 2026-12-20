#!/usr/bin/env node
// Ottaa dokumentaation kuvakaappaukset paikallisesta lukupinosta
// docs/kuvat/-kansioon. Aja seed.mjs ensin. Ks. README.md tässä kansiossa.
//
//   node scripts/kuvakaappaukset/kaappaa.mjs            kaikki kuvat
//   node scripts/kuvakaappaukset/kaappaa.mjs kirja lue  vain nämä
//
// Huom: pistokoe-kuva vastaa yhteen väitteeseen selaimessa, joten se
// muuttaa kantaa. Aja seed.mjs uudelleen ennen seuraavaa kaappausta.

import { mkdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { JUURI, KANSIO, OSOITE, devVars, istuntoEvaste, kohdeviikko, lueDemo, pyynto, tarkistaPalvelin } from "./yhteinen.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const ULOS = path.join(JUURI, "docs", "kuvat");
const PUHELIN = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const TYOPOYTA = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 };

const vars = devVars();
const demo = lueDemo();

/** Odota fontit, kuvat ja asettelu, jotta kuva ei jää kesken latauksen. */
async function valmis(page, sallitut = []) {
	await page.evaluate(() => document.fonts.ready);
	// Laiskat kuvat näkymän ulkopuolella eivät lataudu koskaan, joten niitä ei odoteta.
	await page.waitForFunction(() => [...document.images].filter((i) => i.loading !== "lazy" || i.getBoundingClientRect().top < innerHeight).every((i) => i.complete), null, { timeout: 15000 });
	await page.waitForTimeout(400);
	const virhe = await page.evaluate(() => {
		const t = document.body.innerText;
		return ["Ladataan…", "ei löytynyt", "Ei tuloksia", "unauthorized", "Kirjaudu GitHubilla"].find((x) => t.includes(x)) ?? null;
	});
	if (sallitut.includes(virhe)) return;
	if (virhe) throw new Error(`Sivulla näkyy "${virhe}" — onko seed.mjs ajettu?`);
}

/** Kuvan alareuna: elementin alareuna + väli, enintään sivun korkeus. */
async function alareuna(page, selector, vali = 16, monesko = 0) {
	return page.evaluate(
		([sel, v, n]) => {
			const el = document.querySelectorAll(sel)[n];
			const h = document.documentElement.scrollHeight;
			if (!el) return h;
			return Math.min(h, Math.ceil(el.getBoundingClientRect().bottom + scrollY + v));
		},
		[selector, vali, monesko],
	);
}

async function main() {
	await tarkistaPalvelin();
	mkdirSync(ULOS, { recursive: true });
	const vienti = await pyynto(vars, "/api/export");
	const konseptit = JSON.parse(readFileSync(path.join(KANSIO, "konseptit.json"), "utf8")).tallennukset;
	const id = (avain) => {
		const t = demo.tallennukset.find((x) => x.avain === avain) ?? konseptit.find((x) => x.avain === avain);
		const b = t && vienti.bookmarks.find((x) => x.url === new URL(t.url).toString());
		if (!b) throw new Error(`Tallennusta ${avain} ei löytynyt — aja seed.mjs`);
		return b.id;
	};
	const kokeet = (await pyynto(vars, "/api/quiz")).quizzes;
	if (!kokeet.length) throw new Error("Pistokoetta ei löytynyt — aja seed.mjs");
	const koe = kokeet[0];
	const viikko = kohdeviikko();
	const kuuntelulista = (await pyynto(vars, "/api/omalistat")).listat.find((l) => l.nimi === "Kuuntelulista");
	if (!kuuntelulista) throw new Error("Kuuntelulistaa ei löytynyt — aja seed.mjs");

	// Google Fonts haetaan verkosta. Agenttiympäristössä selaimen on käytettävä
	// samaa välityspalvelinta kuin muutkin työkalut; localhost ohitetaan.
	const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: "localhost,127.0.0.1" } : undefined;
	// Päivämääräkentän muoto (8.10.2026) tulee selainprosessin kielestä, ei kontekstin localesta.
	const browser = await chromium.launch({ ...(proxy ? { proxy } : {}), args: ["--lang=fi-FI"], env: { ...process.env, LANG: "fi_FI.UTF-8" } });
	const evaste = istuntoEvaste(vars);
	const host = new URL(OSOITE).hostname;
	async function konteksti(asetukset, colorScheme = "light", kirjautunut = true) {
		const ctx = await browser.newContext({ ...asetukset, colorScheme, locale: "fi-FI", timezoneId: "Europe/Helsinki" });
		// http://localhost: Secure-lippu jätetään pois, muuten eväste ei kulje.
		if (kirjautunut) await ctx.addCookies([{ ...evaste, domain: host, path: "/", httpOnly: true, secure: false, sameSite: "Lax" }]);
		return ctx;
	}
	// Asennussivu näyttää oman osoitteensa. Kuvaan se vaihdetaan esimerkiksi,
	// jotta lukija näkee oikean muotoisen osoitteen eikä localhostia. <tili> on
	// sama paikkamerkki kuin ohjeissa, eikä se ole kenenkään oikea osoite
	// (11.12.2026: aiempi versio kokosi keksityn osoitteen paloista, jotta CI:n
	// isäntähaku ei osuisi siihen; paikkamerkki ei tarvitse kiertotietä).
	const ESIMERKKI = "https://lukupino.<tili>.workers.dev";
	const esimerkkiosoite = (page) =>
		page.evaluate(
			([oma, esim]) => {
				const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
				for (let n = w.nextNode(); n; n = w.nextNode()) if (n.nodeValue.includes(oma)) n.nodeValue = n.nodeValue.split(oma).join(esim);
			},
			[OSOITE, ESIMERKKI],
		);
	const kokoSivu = (page) => page.evaluate(() => document.documentElement.scrollHeight);

	const kuvat = {
		// 1. Tänään (11.12.2026: lista siirtyi Kirjastoon): hyllyt (pistokoe, kesken, tutkimukset, konseptit, kuuntele, perehdy, helmet, luettavaa).
		etusivu: { ctx: "puhelin", polku: "/", odota: "#hylly .shelf", korkeus: (page) => alareuna(page, "#hylly .shelf", 8, 3) },
		// 15. Kirjasto (11.12.2026): suodattimet ja kaksi ensimmäistä korttia.
		kirjasto: { ctx: "puhelin", polku: "/kirjasto", odota: "#out .bm", korkeus: (page) => alareuna(page, "#out .bm", 16, 1) },
		// 17. Oma lista (20.12.2026): seed.mjs:n kuuntelulista podcasteista ja videoista.
		omalista: { ctx: "puhelin", polku: `/omalista/${kuuntelulista.id}`, odota: "#ol li" },
		// 2. Kortti alapaneelissa, kuten Luettavaa-rivin napautuksesta.
		kortti: {
			ctx: "puhelin",
			polku: "/",
			odota: "#hylly .shelf",
			ennen: async (page) => {
				await page.evaluate((bid) => window.kortille({ preventDefault() {} }, bid), id("ebbinghaus"));
				await page.waitForSelector("#ks:not([hidden]) #ksis .bm");
			},
		},
		// 3. Koko litteraatti.
		// Rajataan ensimmäiseen korostettuun kappaleeseen asti, jotta poiminta näkyy.
		litteraatti: {
			ctx: "puhelin",
			polku: `/litteraatti/${id("lukulamppu")}`,
			odota: "#tx .p .hl",
			korkeus: async (page) => {
				await page.evaluate(() => document.querySelector("#tx .hl").closest(".p").setAttribute("data-kuva", "1"));
				return alareuna(page, "#tx .p[data-kuva]", 12);
			},
		},
		// 4. Lukunäkymä korostuksineen.
		lue: { ctx: "puhelin", polku: `/lue/${id("aho")}`, odota: "#tx .p .hl" },
		// 5. Tutkimus: ydin, Kolmessa lauseessa ja tekstin ensimmäinen kuva.
		tutkimus: { ctx: "puhelin", polku: `/tutkimus/${id("ebbinghaus")}`, odota: "#tx figure.kuva img", korkeus: (page) => alareuna(page, "#tx figure.kuva", 20) },
		// 14. Tutkimukset (11.12.2026): aihesirut ja neljä ensimmäistä korttia.
		tutkimukset: { ctx: "puhelin", polku: "/tutkimukset", odota: "#lista .tko", korkeus: (page) => alareuna(page, "#lista .tko", 0, 3) },
		// 7. Viikko mediassa: demon kohdeviikko.
		// Kolme ruutua vierekkäin: jokainen on oma puhelinnäkymänsä (390 × 844).
		viikko: {
			ctx: "puhelin",
			polku: `/viikko/${viikko}`,
			odota: "section.r3",
			kuvaa: async (page, tiedosto) => {
				const palat = [];
				for (let i = 0; i < 3; i++) {
					await page.evaluate((n) => {
						const r = document.getElementById("rata");
						r.scrollLeft = n * r.clientWidth;
					}, i);
					await page.waitForTimeout(300);
					palat.push((await page.screenshot()).toString("base64"));
				}
				const vali = 16;
				const koonti = await browser.newPage({ viewport: { width: 390 * 3 + vali * 2, height: 844 }, deviceScaleFactor: 2 });
				await koonti.setContent(`<body style="margin:0;background:#0c1511;display:flex;gap:${vali}px">${palat.map((b) => `<img src="data:image/png;base64,${b}" style="display:block;width:390px;height:844px">`).join("")}</body>`);
				await koonti.waitForFunction(() => [...document.images].every((i) => i.complete));
				await koonti.screenshot({ path: tiedosto });
				await koonti.close();
			},
		},
		// 8. Poiminnat.
		poiminnat: { ctx: "puhelin", polku: "/poiminnat", odota: "#out .qt" },
		// 9. Kirjamuistio.
		kirja: { ctx: "puhelin", polku: `/kirja/${id("seitsemanveljesta")}`, odota: "#km .sec" },
		// 13. Konseptit (7.12.2026): ruudukko ja yksi konsepti galleriaineen ja kaavioineen.
		konseptit: { ctx: "puhelin", polku: "/konseptit", odota: ".kc img" },
		konsepti: { ctx: "puhelin", polku: `/konsepti/${id("feynman")}`, odota: "#tx pre.mermaid svg", korkeus: (page) => alareuna(page, "#tx figure.kuva", 20) },
		// 10. Lisää-paneeli auki. Leveässä ikkunassa, koska puhelimessa plussaa ei ole (12.12.2026).
		lisaa: {
			ctx: "tyopoyta",
			polku: "/",
			odota: "#hylly .shelf",
			ennen: async (page) => {
				await page.click(".paanavi .plus");
				await page.waitForSelector("#add.open");
			},
			korkeus: (page) => alareuna(page, "#hylly .shelf", 24, 0),
		},
		// 11. Työpöytä: navigaatio yläpalkissa ja hyllyt Konseptit-riviin asti.
		tyopoyta: { ctx: "tyopoyta", polku: "/", odota: "#hylly .shelf", korkeus: (page) => alareuna(page, "#hylly .shelf", 24, 2) },
		// 12. Tumma teema.
		"etusivu-tumma": { ctx: "tumma", polku: "/", odota: "#hylly .shelf", korkeus: (page) => alareuna(page, "#hylly .shelf", 8, 3) },
		// 16. Asennussivu kirjautuneena ja kirjautumatta. Istuntoevästeessä ei ole
		// kirjautumisaikaa, joten sivu ei pidä istuntoa tuoreena eikä näytä tokeneita.
		asennus: { ctx: "puhelin", polku: "/asennus", odota: "h1", ennen: esimerkkiosoite, korkeus: kokoSivu },
		"asennus-ulos": { ctx: "ulos", polku: "/asennus", odota: "h1", ennen: esimerkkiosoite, korkeus: kokoSivu, sallitut: ["Kirjaudu GitHubilla"] },
		// 6. Pistokoe: vastataan yhteen väitteeseen, jolloin perustelu ja lähde näkyvät.
		// Viimeisenä, koska vastaus muuttaa etusivun pistokoebanneria (4/12 → 5/12).
		pistokoe: {
			ctx: "puhelin",
			polku: `/pistokoe/${koe.id}`,
			odota: ".card",
			ennen: async (page) => {
				const v = demo.pistokoe.kaappauksessa_vastataan;
				const nyt = await page.textContent(".vn");
				if (!nyt.startsWith(`Väite ${v.pos}/`)) throw new Error(`Pistokoe ei ole väitteessä ${v.pos} (${nyt}) — aja seed.mjs uudelleen`);
				await page.click(`.btns [data-a="${v.answer}"]`);
				if (v.answer !== -1) await page.click(`.btns [data-c="${v.confident}"]`);
				await page.waitForSelector(".card .rv");
			},
		},
	};

	const valitut = process.argv.slice(2).filter((x) => !x.startsWith("-"));
	for (const v of valitut) if (!kuvat[v]) throw new Error(`Tuntematon kuva: ${v}. Vaihtoehdot: ${Object.keys(kuvat).join(", ")}`);
	const kontekstit = {};
	for (const [nimi, k] of Object.entries(kuvat)) {
		if (valitut.length && !valitut.includes(nimi)) continue;
		kontekstit[k.ctx] ??= await konteksti(k.ctx === "tyopoyta" ? TYOPOYTA : PUHELIN, k.ctx === "tumma" ? "dark" : "light", k.ctx !== "ulos");
		const page = await kontekstit[k.ctx].newPage();
		await page.goto(OSOITE + k.polku, { waitUntil: "networkidle" });
		await page.waitForSelector(k.odota, { timeout: 15000 });
		await valmis(page, k.sallitut);
		if (k.ennen) {
			await k.ennen(page);
			await valmis(page, k.sallitut);
		}
		const tiedosto = path.join(ULOS, `${nimi}.png`);
		if (k.kuvaa) await k.kuvaa(page, tiedosto);
		else if (k.korkeus) {
			// Pitkä kuva: ikkunaa venytetään eikä käytetä fullPagea, koska fullPage
			// pudottaa mobiiliemuloinnin ja hyllyrivit rivittyvät kuin työpöydällä.
			const leveys = page.viewportSize().width;
			await page.setViewportSize({ width: leveys, height: Math.max(844, await k.korkeus(page)) });
			await valmis(page, k.sallitut);
			await page.setViewportSize({ width: leveys, height: Math.max(844, await k.korkeus(page)) });
			await page.screenshot({ path: tiedosto });
		} else await page.screenshot({ path: tiedosto });
		console.log(`${nimi}.png  ${Math.round(statSync(tiedosto).size / 1024)} kt`);
		await page.close();
	}
	await browser.close();
}

main().catch((e) => {
	console.error("✗ " + (e instanceof Error ? e.message : String(e)));
	process.exit(1);
});
