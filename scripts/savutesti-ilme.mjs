#!/usr/bin/env node
// Savutesti ilmeelle (11.12.2026, visuaalisen suunnan vaihe 2): sama paletti
// ja samat kolme kirjasinta jokaisella sivulla, nimetty navigaatio ja kortit
// ilman pudotusvalikoita. Testi lukee selaimen laskemat tyylit, ei lähdekoodia,
// joten se huomaa myös sivun oman ylikirjoituksen.
//
//   npx wrangler dev --local --port 8788                  (omaan päätteeseen)
//   node scripts/kuvakaappaukset/seed.mjs --tyhjenna      (demodata)
//   node scripts/savutesti-ilme.mjs                        kaikki ryhmät
//   node scripts/savutesti-ilme.mjs teema kuori            vain nämä (teema, kuori, kortti, viimeistely)
//
// Vain paikallinen palvelin (scripts/kuvakaappaukset/yhteinen.mjs hylkää muun).
// Testi luo oman tallennuksensa ja poistaa sen lopuksi.

import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { OSOITE, devVars, istuntoEvaste, pyynto, tarkistaPalvelin } from "./kuvakaappaukset/yhteinen.mjs";

const vars = devVars();
const evaste = istuntoEvaste(vars);
const api = (p, o) => pyynto(vars, p, o);
const ui = (p, o = {}) => pyynto(vars, p, { ...o, evaste });

// Paletti: docs/superpowers/specs/2026-12-11-yksi-ilme-design.md ja src/teema.ts.
const VAALEA = { "--bg": "#f6f3ea", "--card": "#fffdf7", "--soft": "#ece8da", "--line": "#e1dccd", "--fg": "#16221c", "--mut": "#5d685f", "--acc": "#2a6249", "--pri": "#1e3a2f", "--on-pri": "#f6f3ea", "--star": "#e3b341", "--star-ink": "#855a00", "--ok": "#1b6e45", "--danger": "#b3261e" };
const TUMMA = { "--bg": "#0f1814", "--card": "#17241e", "--soft": "#1d2c25", "--line": "#2b3b32", "--fg": "#ecebe2", "--mut": "#9eaaa2", "--acc": "#8fc9a9", "--pri": "#ecebe2", "--on-pri": "#0f1814", "--star": "#e3b341", "--star-ink": "#e3b341", "--ok": "#5fcf97", "--danger": "#f08a80" };
const FONTTILINKKI = "https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=DM+Sans:opsz,wght@9..40,400..700&family=Literata:ital,opsz,wght@0,7..72,400..700;1,7..72,400&display=swap";
const SINISET = ["11,95,255", "110,160,255", "91,140,255"];
const KIRJASIMET = ["DM Sans", "DM Serif Display", "Literata"];
const rgb = (hex) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ")})`;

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
		console.error("  ✗ " + nimi + "\n    " + String(e.message).split("\n").slice(0, 70).join("\n    "));
		process.exitCode = 1;
	}
}

/** Sivun lasketut tyylit yhdellä kutsulla. Ajetaan selaimessa. */
function luotain([siniset, ohitettavat]) {
	const cs = (el) => getComputedStyle(el);
	const kanvas = document.createElement("canvas");
	kanvas.width = kanvas.height = 1;
	const k = kanvas.getContext("2d", { willReadFrequently: true });
	const muisti = new Map();
	// Mikä tahansa CSS-väri (rgb, color(srgb …), color-mix) → [r,g,b,a].
	const vari = (s) => {
		if (muisti.has(s)) return muisti.get(s);
		k.clearRect(0, 0, 1, 1);
		k.fillStyle = "#000";
		k.fillStyle = s;
		k.fillRect(0, 0, 1, 1);
		const d = k.getImageData(0, 0, 1, 1).data;
		const v = [d[0], d[1], d[2], d[3] / 255];
		muisti.set(s, v);
		return v;
	};
	const paalle = (ylä, ala) => {
		const a = ylä[3];
		return [0, 1, 2].map((i) => ylä[i] * a + ala[i] * (1 - a)).concat(1);
	};
	const lum = (c) => {
		const f = (x) => ((x /= 255) <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
		return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
	};
	const suhde = (a, b) => {
		const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
		return (x + 0.05) / (y + 0.05);
	};
	const nakyy = (el) => {
		const r = el.getBoundingClientRect();
		if (!r.width || !r.height) return false;
		const s = cs(el);
		return s.visibility !== "hidden" && s.display !== "none";
	};
	const polku = (el) => {
		const osat = [];
		for (let e = el; e && e !== document.body && osat.length < 4; e = e.parentElement) osat.unshift(e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + (typeof e.className === "string" && e.className ? "." + e.className.trim().split(/\s+/).join(".") : ""));
		return osat.join(" > ");
	};
	/** Lähin läpinäkymätön tausta; null, jos matkalla on kuva tai liukuväri. */
	const tausta = (el) => {
		const kerrokset = [];
		for (let e = el; e; e = e.parentElement) {
			const s = cs(e);
			if (s.backgroundImage !== "none") return null;
			const c = vari(s.backgroundColor);
			if (c[3] > 0) kerrokset.push(c);
			if (c[3] === 1) break;
		}
		let t = [255, 255, 255, 1];
		for (const c of kerrokset.reverse()) t = paalle(c, t);
		return t;
	};
	const root = cs(document.documentElement);
	const tulos = { muuttujat: {}, runko: cs(document.body).backgroundColor, runkofontti: cs(document.body).fontFamily, sinista: [], kirjasimet: {}, kontrasti: [], linkit: [...document.querySelectorAll('link[href*="fonts.googleapis.com/css2"]')].map((l) => l.getAttribute("href")) };
	for (const n of ["--bg", "--card", "--soft", "--line", "--fg", "--mut", "--acc", "--pri", "--on-pri", "--star", "--star-ink", "--ok", "--danger"]) tulos.muuttujat[n] = root.getPropertyValue(n).trim();
	for (const el of document.body.querySelectorAll("*")) {
		if (!nakyy(el)) continue;
		const s = cs(el);
		for (const ominaisuus of ["color", "backgroundColor", "borderTopColor", "borderBottomColor", "borderLeftColor", "outlineColor", "fill", "stroke"]) {
			const arvo = s[ominaisuus];
			if (!arvo || arvo === "none") continue;
			const c = vari(arvo);
			if (c[3] > 0 && siniset.includes(c.slice(0, 3).join(","))) tulos.sinista.push(polku(el) + " " + ominaisuus);
		}
		if (el.closest("svg")) continue;
		const omaTeksti = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
		if (!omaTeksti) continue;
		const fontti = s.fontFamily.split(",")[0].trim().replace(/^["']|["']$/g, "");
		if (!tulos.kirjasimet[fontti]) tulos.kirjasimet[fontti] = polku(el);
		if (el.disabled || el.closest(ohitettavat) || el.tagName === "OPTION") continue;
		const pohja = tausta(el);
		if (!pohja) continue;
		let lapi = 1;
		for (let e = el; e; e = e.parentElement) lapi *= Number(cs(e).opacity);
		const v = vari(s.color);
		const teksti = paalle([v[0], v[1], v[2], v[3] * lapi], pohja);
		const koko = parseFloat(s.fontSize);
		const iso = koko >= 24 || (koko >= 18.66 && Number(s.fontWeight) >= 700);
		const raja = iso ? 3 : 4.5;
		const sh = suhde(teksti, pohja);
		if (sh < raja) tulos.kontrasti.push(sh.toFixed(2) + " < " + raja + "  " + polku(el) + '  "' + el.textContent.trim().slice(0, 30) + '"');
	}
	tulos.sinista = [...new Set(tulos.sinista)].slice(0, 8);
	tulos.kontrasti = [...new Set(tulos.kontrasti)].slice(0, 12);
	return tulos;
}
/** Viimeistelyn mitat yhdellä kutsulla: kuvakkeet, pienet otsikkorivit, merkkivälit, pyöristykset ja siirtymät. Ajetaan selaimessa. */
function viimeistelyLuotain() {
	const cs = (el) => getComputedStyle(el);
	const polku = (el) => {
		const osat = [];
		for (let e = el; e && e !== document.body && osat.length < 3; e = e.parentElement) osat.unshift(e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + (typeof e.className === "string" && e.className ? "." + e.className.trim().split(/\s+/).join(".") : ""));
		return osat.join(" > ");
	};
	const t = { kuvakkeet: [], kickerit: [], merkkivali: [], pyoristys: [], kaari: [], piilo: [] };
	// Kuvake on koriste: nimen kantaa nappi tai linkki (aria-label tai teksti), joten ruudunlukija ohittaa kuvan.
	for (const svg of document.querySelectorAll("svg")) if (svg.getAttribute("aria-hidden") !== "true" && svg.getAttribute("role") !== "img") t.piilo.push(polku(svg));
	for (const svg of document.querySelectorAll('svg[stroke="currentColor"]')) {
		const w = Number(svg.getAttribute("width")), sw = svg.getAttribute("stroke-width");
		if (!svg.getBoundingClientRect().width) continue;
		if (w >= 14 ? sw !== "1.75" || ![16, 18, 22].includes(w) : sw !== "2") t.kuvakkeet.push(`${polku(svg)} ${w}px/${sw}`);
	}
	for (const el of document.querySelectorAll("body *")) {
		const r = el.getBoundingClientRect();
		if (!r.width || !r.height) continue;
		const s = cs(el), koko = parseFloat(s.fontSize), vali = s.letterSpacing === "normal" ? 0 : parseFloat(s.letterSpacing);
		const omaTeksti = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
		// Kirjan selkä on kuva kirjasta, ei käyttöliittymän otsikkorivi.
		if (omaTeksti && s.textTransform === "uppercase" && koko < 13 && !el.closest(".spine") && (koko !== 11 || Math.abs(vali - 1.32) > 0.02)) t.kickerit.push(`${polku(el)} ${koko}px/${(vali / koko).toFixed(2)}em`);
		if (omaTeksti && vali < 0 && koko < 40) t.merkkivali.push(`${polku(el)} ${koko}px/${vali}px`);
		for (const k of ["borderTopLeftRadius", "borderTopRightRadius", "borderBottomLeftRadius", "borderBottomRightRadius"]) {
			const v = s[k];
			if (v.includes("%") || v.includes(" ")) continue;
			const px = parseFloat(v);
			if (px >= 99 || px * 2 >= Math.min(r.width, r.height) - 0.5) continue;
			if (![0, 2, 4, 6, 8, 10, 12, 16].includes(px)) t.pyoristys.push(`${polku(el)} ${v}`);
		}
		const kestot = s.transitionDuration.split(",").map(parseFloat), kaaret = s.transitionTimingFunction.split(/,(?![^(]*\))/).map((x) => x.trim());
		kestot.forEach((d, i) => { if (d > 0 && (kaaret[i % kaaret.length] || kaaret[0]) !== "cubic-bezier(0.22, 1, 0.36, 1)") t.kaari.push(`${polku(el)} ${s.transitionProperty} ${kaaret[i % kaaret.length]}`); });
	}
	for (const k of Object.keys(t)) t[k] = [...new Set(t[k])].slice(0, 12);
	return t;
}
// Teksti kuvan, kannen tai kirjan selän päällä: pohjaa ei voi laskea tyyleistä.
const OHITA_KONTRASTI = ".spine, .tile .badge, .tile .play, .tkk, .ktile em, .th, mark";

let oma = null;
const OTE = "Lukeminen hidastuu, kun tekstiä alkaa alleviivata ja kysyä itseltään, mitä kirjoittaja oikeastaan väittää. Juuri se hidastuminen on koko asian ydin: muistiin jää se, mitä on käsitellyt, ei se, minkä yli silmä on liukunut. Tämä ote on testin oma, ja se poistetaan lopuksi.";

async function sivut() {
	const haku = async (q) => (await ui("/ui/search?limit=5&q=" + encodeURIComponent(q))).bookmarks;
	const tut = (await ui("/ui/tutkimukset")).tutkimukset[0];
	const kon = (await ui("/ui/konseptit?tyyppi=konsepti&limit=3")).konseptit[0];
	const koe = (await ui("/ui/quiz?limit=1")).quizzes[0];
	const lit = (await haku("has:transcript"))[0];
	const kirja = (await haku("media:kirja"))[0];
	const omaLista = (await ui("/ui/omalistat")).listat[0];
	if (!tut || !kon || !koe || !lit || !kirja || !omaLista) throw new Error("Demodata puuttuu — aja: node scripts/kuvakaappaukset/seed.mjs --tyhjenna");
	return [
		["Tänään", "/", "lista", "#hylly .shelf"],
		["Kirjasto", "/kirjasto", "lista", "#out .bm"],
		["Tutkimukset", "/tutkimukset", "lista", "#lista .tko"],
		["Tutkimus", "/tutkimus/" + tut.id, "luku", "#tx h2"],
		["Konseptit", "/konseptit", "lista", "main a[href^='/konsepti/']"],
		["Konsepti", "/konsepti/" + kon.id, "luku", "h1"],
		["Poiminnat", "/poiminnat", "lista", "#out .qt"],
		["Pistokokeet", "/pistokoe", "lista", "#app a[href^='/pistokoe/']"],
		["Pistokoe", "/pistokoe/" + koe.id, "luku", "#app h1, #app h2"],
		["Kirja", "/kirja/" + kirja.id, "luku", "h1"],
		["Litteraatti", "/litteraatti/" + lit.id, "luku", ".lt h1"],
		["Lukija", "/lue/" + oma.id, "luku", "h1"],
		["Oma lista", "/omalista/" + omaLista.id, "luku", ".ol li"],
		["Tiedosto", "/ui/view/testi.txt?t=Testi", "muu", ".bar"],
		["Asennus", "/asennus", "muu", "h1"],
	];
}

await tarkistaPalvelin();
const { chromium } = createRequire(import.meta.url)("playwright");
const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: "localhost,127.0.0.1" } : undefined;
const selain = await chromium.launch({ ...(proxy ? { proxy } : {}) });
const virheet = [];
async function konteksti({ leveys = 390, korkeus = 844, teema = "light", kirjautunut = true } = {}) {
	const ctx = await selain.newContext({ viewport: { width: leveys, height: korkeus }, colorScheme: teema, locale: "fi-FI", timezoneId: "Europe/Helsinki", hasTouch: leveys < 760 });
	if (kirjautunut) await ctx.addCookies([{ ...evaste, domain: new URL(OSOITE).hostname, path: "/", httpOnly: true, secure: false, sameSite: "Lax" }]);
	const sivu = await ctx.newPage();
	sivu.setDefaultTimeout(6000);
	sivu.on("pageerror", (e) => virheet.push(sivu.url().replace(OSOITE, "") + ": " + String(e)));
	return { ctx, sivu };
}
async function avaa(sivu, polku, odota) {
	await sivu.goto(OSOITE + polku, { waitUntil: "domcontentloaded" });
	if (odota) await sivu.waitForSelector(odota, { state: "attached" });
	await sivu.evaluate(() => document.fonts.ready);
}

try {
	// Tuonti eikä /api/add: lisäys hakisi metatiedot verkosta.
	// Keskeytyneen ajon jäänne pois, ettei haku osu kahteen samannimiseen.
	for (const b of (await api("/api/export")).bookmarks.filter((x) => x.url.startsWith("https://example.com/ilme-savutesti-"))) await ui(`/ui/bookmark/${b.id}/delete`, { method: "POST" });
	const omaUrl = "https://example.com/ilme-savutesti-" + Date.now();
	await api("/api/import", { method: "POST", body: { bookmarks: [{ url: omaUrl, title: "Ilmeen savutesti: hidas lukeminen", excerpt: OTE, summary: "Testin oma tallennus." }] } });
	oma = (await api("/api/export")).bookmarks.find((b) => b.url === omaUrl);
	assert.ok(oma, "testitallennus syntyi");
	const SIVUT = await sivut();

	ryhma("teema", "Teema: värit ja fontit");
	if (!ohita) {
		const mitat = {};
		for (const teema of ["light", "dark"]) {
			const { ctx, sivu } = await konteksti({ teema });
			mitat[teema] = [];
			for (const [nimi, polku, , odota] of SIVUT) {
				await avaa(sivu, polku, odota);
				mitat[teema].push([nimi, await sivu.evaluate(luotain, [SINISET, OHITA_KONTRASTI])]);
			}
			await ctx.close();
			const ulkona = await konteksti({ teema, kirjautunut: false });
			await avaa(ulkona.sivu, "/", ".login");
			mitat[teema].push(["Kirjautuminen", await ulkona.sivu.evaluate(luotain, [SINISET, OHITA_KONTRASTI])]);
			await ulkona.ctx.close();
		}
		const kooste = (teema, fn) => mitat[teema].map(([nimi, m]) => [nimi, fn(m, nimi)]).filter(([, v]) => v !== null && v !== undefined);
		const tyhja = (lista) => assert.deepEqual(lista, []);
		await testi("jokaisella sivulla on teeman värit (vaalea; litteraatti aina tumma)", () =>
			tyhja(kooste("light", (m, nimi) => {
				const odotettu = nimi === "Litteraatti" ? TUMMA : VAALEA;
				const erot = Object.keys(odotettu).filter((n) => m.muuttujat[n].toLowerCase() !== odotettu[n]).map((n) => `${n}=${m.muuttujat[n] || "(puuttuu)"}`);
				if (m.runko !== rgb(odotettu["--bg"])) erot.push("body " + m.runko);
				return erot.length ? erot.join(" ") : null;
			})));
		await testi("tummassa tilassa pohja on havun yö", () =>
			tyhja(kooste("dark", (m) => {
				const erot = Object.keys(TUMMA).filter((n) => m.muuttujat[n].toLowerCase() !== TUMMA[n]).map((n) => `${n}=${m.muuttujat[n] || "(puuttuu)"}`);
				if (m.runko !== rgb(TUMMA["--bg"])) erot.push("body " + m.runko);
				return erot.length ? erot.join(" ") : null;
			})));
		await testi("sininen ei näy missään (vaalea ja tumma)", () => tyhja([...kooste("light", (m) => (m.sinista.length ? m.sinista : null)), ...kooste("dark", (m) => (m.sinista.length ? m.sinista : null))]));
		// Jakosivu on tulosteen näköinen ja pysyy vaaleana; siitä katsotaan vain, ettei korostus ole sininen.
		await testi("tutkimuksen jakosivulla ei ole sinistä", async () => {
			const { ctx, sivu } = await konteksti({ leveys: 900 });
			await avaa(sivu, SIVUT.find(([n]) => n === "Tutkimus")[1] + "/jaa", "h1");
			const m = await sivu.evaluate(luotain, [SINISET, OHITA_KONTRASTI]);
			await ctx.close();
			// Logon sininen kirja on sovelluskuvake (src/icon.ts) ja omistajan päätös: se jää.
			assert.deepEqual(m.sinista.filter((p) => !p.includes("svg > g > rect")), []);
		});
		await testi("sivulla on yksi fonttilinkki ja se on sama kaikilla", () => tyhja(kooste("light", (m) => (m.linkit.length === 1 && m.linkit[0] === FONTTILINKKI ? null : m.linkit.length + " linkkiä: " + m.linkit.join(" | ").slice(0, 160)))));
		await testi("kirjasimia on kolme: DM Sans, DM Serif Display ja Literata", () =>
			tyhja(kooste("light", (m) => {
				const muut = Object.entries(m.kirjasimet).filter(([f]) => !KIRJASIMET.includes(f) && f !== "ui-monospace");
				if (!m.runkofontti.replace(/["']/g, "").startsWith("DM Sans")) muut.push(["body", m.runkofontti]);
				return muut.length ? muut.map(([f, p]) => `${f} (${p})`).join("; ") : null;
			})));
		await testi("teksti erottuu pohjastaan (vaalea)", () => tyhja(kooste("light", (m) => (m.kontrasti.length ? m.kontrasti : null))));
		await testi("teksti erottuu pohjastaan (tumma)", () => tyhja(kooste("dark", (m) => (m.kontrasti.length ? m.kontrasti : null))));
	}

	ryhma("kuori", "Kuori: nimetty navigaatio");
	if (!ohita) {
		const LISTAT = [["/", "tanaan"], ["/kirjasto", "kirjasto"], ["/tutkimukset", "opit"], ["/konseptit", "opit"], ["/poiminnat", "opit"], ["/pistokoe", "kertaus"]];
		const polkuOf = (nimi) => SIVUT.find(([n]) => n === nimi)[1];
		const LUKU = [["Tutkimus", "Tutkimukset", "/tutkimukset"], ["Konsepti", "Konseptit", "/konseptit"], ["Pistokoe", "Pistokoe", "/pistokoe"], ["Kirja", "Lukupino", "/"], ["Litteraatti", "Lukupino", "/"], ["Lukija", "Lukupino", "/"], ["Oma lista", "Kirjasto", "/kirjasto"]];
		const { ctx, sivu: s } = await konteksti();
		const pathname = () => s.evaluate(() => location.pathname);

		await testi("listasivuilla on päänavigaatio ja oikea välilehti", async () => {
			for (const [polku, osio] of LISTAT) {
				await avaa(s, polku, "nav.paanavi");
				const n = await s.evaluate(() => {
					const nav = document.querySelector("nav.paanavi");
					// Puhelimessa plussaa ei näytetä (12.12.2026): lisäykset tulevat jakovalikon pikakomennosta.
					return { nimi: nav.getAttribute("aria-label"), lapset: [...nav.children].filter((e) => e.getClientRects().length).map((e) => (e.matches(".plus") ? "+" : e.textContent.trim())), nyt: [...nav.querySelectorAll("[aria-current=page]")].map((e) => e.dataset.osio), navi: document.body.classList.contains("navi") };
				});
				assert.deepEqual(n, { nimi: "Päänavigaatio", lapset: ["Tänään", "Kirjasto", "Opit", "Kertaus"], nyt: [osio], navi: true }, polku);
			}
		});
		await testi("lukusivuilla ei ole päänavigaatiota vaan nimetty paluulinkki", async () => {
			for (const [nimi, teksti, href] of LUKU) {
				await avaa(s, polkuOf(nimi), "header a.paluu");
				const n = await s.evaluate(() => ({ nav: !!document.querySelector("nav.paanavi"), navi: document.body.classList.contains("navi"), teksti: document.querySelector("header a.paluu").textContent.trim(), href: document.querySelector("header a.paluu").getAttribute("href") }));
				assert.deepEqual(n, { nav: false, navi: false, teksti, href }, nimi);
			}
		});
		await testi("puhelimessa navigaatio on alapalkki, leveällä yläpalkissa", async () => {
			const mitat = () => s.evaluate(() => {
				const nav = document.querySelector("nav.paanavi"), r = nav.getBoundingClientRect();
				return { position: getComputedStyle(nav).position, yla: Math.round(r.top), ala: Math.round(r.bottom), ikkuna: innerHeight, matalin: Math.min(...[...nav.children].filter((e) => e.getClientRects().length).map((e) => Math.round(e.getBoundingClientRect().height))), otsakkeessa: !!nav.closest("header") };
			});
			await avaa(s, "/tutkimukset", "nav.paanavi");
			const p = await mitat();
			assert.equal(p.position, "fixed");
			assert.equal(p.ala, p.ikkuna);
			assert.ok(p.matalin >= 44, "välilehden korkeus " + p.matalin);
			const tasan = await s.evaluate(() => { const k = [...document.querySelector("nav.paanavi").children].map((e) => e.getBoundingClientRect()).filter((r) => r.width); return { kpl: k.length, ero: Math.round(Math.max(...k.map((r) => r.width)) - Math.min(...k.map((r) => r.width))), yht: Math.round(k.reduce((a, r) => a + r.width, 0)), ikkuna: innerWidth }; });
			assert.equal(tasan.kpl, 4, "alapalkissa on neljä välilehteä");
			assert.ok(tasan.ero <= 1, "välilehdet ovat yhtä leveitä: ero " + tasan.ero);
			assert.ok(tasan.yht >= tasan.ikkuna - 16, "välilehdet täyttävät palkin: " + tasan.yht + " / " + tasan.ikkuna);
			const levea = await konteksti({ leveys: 1280, korkeus: 800 });
			await avaa(levea.sivu, "/tutkimukset", "nav.paanavi");
			const l = await levea.sivu.evaluate(() => {
				const nav = document.querySelector("nav.paanavi");
				const nimi = (e) => (e.matches(".plus") ? "+" : e.textContent.trim());
				const nakyvat = [...nav.children].filter((e) => e.getClientRects().length);
				return { position: getComputedStyle(nav).position, yla: Math.round(nav.getBoundingClientRect().top), header: Math.round(document.querySelector("header").getBoundingClientRect().bottom), dom: nakyvat.map(nimi), ruudulla: [...nakyvat].sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left).map(nimi) };
			});
			await levea.ctx.close();
			assert.notEqual(l.position, "fixed");
			assert.ok(l.yla < 80 && l.yla < l.header, JSON.stringify(l));
			assert.deepEqual(l.ruudulla, ["Tänään", "Kirjasto", "Opit", "Kertaus", "+"], "leveässä ikkunassa plus on rivin lopussa");
			assert.deepEqual(l.dom, l.ruudulla, "sarkainjärjestys on sama kuin ruudulla");
		});
		await testi("alapalkki ei peitä sivun viimeistä riviä", async () => {
			for (const [polku, odota] of [["/kirjasto", "#out .bm"], ["/tutkimukset", "#lista .tko"], ["/poiminnat", "#out .qt"], ["/", "#hylly .shelf"]]) {
				await avaa(s, polku, odota);
				const n = await s.evaluate(async () => {
					scrollTo(0, document.documentElement.scrollHeight);
					await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
					const nav = document.querySelector("nav.paanavi").getBoundingClientRect();
					const lehdet = [...document.querySelectorAll("main *, #hylly *")].filter((e) => !e.children.length && e.getBoundingClientRect().height > 0 && getComputedStyle(e).visibility !== "hidden");
					return { nav: Math.round(nav.top), alin: Math.round(Math.max(...lehdet.map((e) => e.getBoundingClientRect().bottom))), n: lehdet.length };
				});
				assert.ok(n.n > 0 && n.alin <= n.nav, polku + " " + JSON.stringify(n));
			}
		});
		await testi("paneeli peittää alapalkin", async () => {
			await avaa(s, "/", "#hylly .arv");
			await s.locator("#hylly .arv").first().click();
			await s.waitForSelector("#arv:not([hidden])");
			const paalla = await s.evaluate(() => {
				const r = document.querySelector("nav.paanavi").getBoundingClientRect();
				return [0.15, 0.5, 0.85].map((x) => !!document.elementFromPoint(r.left + r.width * x, r.top + r.height / 2).closest("#arv"));
			});
			assert.deepEqual(paalla, [true, true, true]);
			await s.evaluate(() => suljeArv());
		});
		await testi("Tänään näyttää hyllyt, Kirjasto listan", async () => {
			const tila = () => s.evaluate(() => {
				const n = (v) => { const e = document.querySelector(v); return !!e && e.getBoundingClientRect().height > 0; };
				return { hylly: n("#hylly"), lista: n("#out"), suod: n("#lists"), otsikko: n("#allh") ? document.querySelector("#allh").textContent.trim() : null };
			});
			await avaa(s, "/", "#hylly .shelf");
			assert.deepEqual(await tila(), { hylly: true, lista: false, suod: false, otsikko: null });
			await avaa(s, "/kirjasto", "#out .bm");
			await s.waitForSelector("#lists button");
			assert.deepEqual(await tila(), { hylly: false, lista: true, suod: true, otsikko: "Kirjasto" });
			assert.equal(await s.evaluate(() => document.querySelectorAll("#hylly .shelf").length), 0, "Kirjasto ei lataa hyllyjä");
		});
		await testi("haku Tänään-sivulla vaihtaa Kirjastoon", async () => {
			await avaa(s, "/", "#hylly .shelf");
			await s.locator("#q").pressSequentially("savutesti");
			await s.waitForFunction(() => location.pathname === "/kirjasto");
			await s.waitForSelector("#out .bm");
			const n = await s.evaluate(() => ({ kohdistus: document.activeElement && document.activeElement.id, arvo: document.querySelector("#q").value, nyt: [...document.querySelectorAll("nav.paanavi [aria-current=page]")].map((e) => e.dataset.osio), otsikot: [...document.querySelectorAll("#out .bm .t")].map((e) => e.textContent), hylly: document.querySelector("#hylly").getBoundingClientRect().height, luokka: document.body.className }));
			assert.equal(n.kohdistus, "q");
			assert.equal(n.arvo, "savutesti");
			assert.deepEqual(n.nyt, ["kirjasto"]);
			assert.ok(n.otsikot.some((t) => t.includes("Ilmeen savutesti")), n.otsikot.join(" | "));
			assert.equal(n.hylly, 0);
			assert.equal(n.luokka, "navi kirjasto");
		});
		await testi("leveässä ikkunassa plus avaa lisäyksen", async () => {
			const { ctx: lctx, sivu: l } = await konteksti({ leveys: 1280, korkeus: 800 });
			try {
				await avaa(l, "/", "nav.paanavi .plus");
				await l.locator("nav.paanavi .plus").click();
				await l.waitForSelector("#add.open");
				assert.equal(await l.evaluate(() => document.activeElement && document.activeElement.name), "url");
				await avaa(l, "/tutkimukset", "nav.paanavi .plus");
				await l.locator("nav.paanavi .plus").click();
				await l.waitForFunction(() => location.pathname === "/kirjasto");
				await l.waitForSelector("#add.open");
				await l.waitForSelector("#out .bm");
			} finally {
				await lctx.close();
			}
		});
		await testi("lisäys Tänään-sivulla näyttää uuden kortin Kirjastossa", async () => {
			const nimi = "Ilmeen savutestin kirja " + Date.now();
			const { ctx: lctx, sivu: l } = await konteksti({ leveys: 1280, korkeus: 800 });
			try {
				await avaa(l, "/", "#hylly .shelf");
				await l.locator("nav.paanavi .plus").click();
				await l.locator("#add input[name=url]").fill(nimi);
				await l.locator("#add button[type=submit]").click();
				await l.waitForFunction(() => location.pathname === "/kirjasto");
				await l.waitForSelector("#out .bm.new");
				const n = await l.evaluate(() => ({ uusi: document.querySelector("#out .bm.new .t").textContent, kpl: document.querySelectorAll("#out .bm").length, viesti: document.querySelector("#addmsg").textContent }));
				assert.equal(n.uusi, nimi);
				assert.ok(n.kpl > 1, "lista latautui: " + n.kpl);
				assert.match(n.viesti, /Kirja lisätty/);
				assert.equal(await l.evaluate((t) => [...document.querySelectorAll("#out .bm .t")].filter((e) => e.textContent === t).length, nimi), 1, "kortti on listassa kerran");
			} finally {
				await lctx.close();
				for (const b of (await api("/api/export")).bookmarks.filter((x) => x.title === nimi)) await ui(`/ui/bookmark/${b.id}/delete`, { method: "POST" });
			}
		});
		await testi("Opit- ja Kertaus-sivuilla on alanavigaatio", async () => {
			const OPIT = [["Tutkimukset", "/tutkimukset"], ["Konseptit", "/konseptit"], ["Poiminnat", "/poiminnat"]];
			const lue = () => s.evaluate(() => { const nav = document.querySelector("nav.alanavi"); return { linkit: [...nav.querySelectorAll("a")].map((a) => [a.textContent.trim(), a.getAttribute("href")]), nyt: [...nav.querySelectorAll("[aria-current=page]")].map((a) => a.getAttribute("href")), nimi: nav.getAttribute("aria-label") }; });
			for (const [, polku] of OPIT) {
				await avaa(s, polku, "nav.alanavi");
				assert.deepEqual(await lue(), { linkit: OPIT, nyt: [polku], nimi: "Opit" }, polku);
			}
			await avaa(s, "/pistokoe", "nav.alanavi");
			assert.deepEqual(await lue(), { linkit: [["Pistokoe", "/pistokoe"], ["Viikko", "/viikko"]], nyt: ["/pistokoe"], nimi: "Kertaus" });
		});
		await testi("kaikki löytyy yhä", async () => {
			const linkit = () => s.evaluate(() => [...new Set([...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")))]);
			const sisaltaa = async (polku, odota, vaaditut) => {
				await avaa(s, polku, odota);
				const l = await linkit();
				assert.deepEqual(vaaditut.filter((v) => !l.includes(v)), [], polku);
			};
			await sisaltaa("/", "nav.paanavi", ["/kirjasto", "/tutkimukset", "/pistokoe", "/logout"]);
			await sisaltaa("/tutkimukset", "nav.alanavi", ["/", "/konseptit", "/poiminnat"]);
			await sisaltaa("/pistokoe", "nav.alanavi", ["/", "/viikko"]);
			await sisaltaa("/viikko", ".nav", ["/", "/pistokoe"]);
		});
		await ctx.close();
		await testi("sivu ei vieritä vaakasuunnassa (390 ja 320 px)", async () => {
			const yli = [];
			for (const leveys of [390, 320]) {
				const k = await konteksti({ leveys, korkeus: 700 });
				for (const [nimi, polku, , odota] of [...SIVUT, ["Viikko", "/viikko", "", ".nav"]]) {
					await avaa(k.sivu, polku, odota);
					const m = await k.sivu.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
					if (m[0] > m[1]) yli.push(`${nimi} ${leveys}: ${m[0]} > ${m[1]}`);
				}
				await k.ctx.close();
			}
			assert.deepEqual(yli, []);
		});
	}

	ryhma("kortti", "Kortti: ei pudotusvalikoita");
	if (!ohita) {
		const { ctx, sivu: s } = await konteksti();
		const TT = `#out .tt[data-id="${oma.id}"]`;
		const tt = () => s.evaluate((v) => document.querySelector(v).textContent, TT);
		const odotaTt = (teksti) => s.waitForFunction(([v, t]) => { const e = document.querySelector(v); return e && e.textContent === t; }, [TT, teksti]);
		await testi("kortissa ei ole pudotusvalikoita", async () => {
			await avaa(s, "/kirjasto", "#out .bm");
			assert.equal(await s.evaluate(() => document.querySelectorAll("#out .bm select").length), 0);
		});
		await testi("tyyppi ja tila näkyvät tekstinä", async () => {
			await s.waitForSelector(TT);
			assert.equal(await tt(), "Artikkeli");
		});
		await testi("tyyppi vaihtuu paneelista", async () => {
			await s.locator(TT).click();
			await s.waitForSelector("#arv:not([hidden])");
			assert.equal(await s.evaluate(() => document.querySelector("#arvt").textContent), oma.title);
			assert.deepEqual(await s.evaluate(() => [...document.querySelectorAll("#arv [data-m].on")].map((e) => e.dataset.m)), ["artikkeli"]);
			await s.locator('#arv [data-m="video"]').click();
			await odotaTt("Video");
			const n = await s.evaluate(() => ({ tilat: [...document.querySelectorAll("#arv [data-p]")].map((e) => e.textContent), valittu: [...document.querySelectorAll("#arv [data-m].on")].map((e) => e.dataset.m), auki: !document.querySelector("#arv").hidden }));
			assert.deepEqual(n, { tilat: ["Katsomatta", "Kesken", "Katsottu"], valittu: ["video"], auki: true });
			assert.equal((await ui("/ui/bookmark/" + oma.id)).media, "video");
		});
		await testi("tila vaihtuu paneelista", async () => {
			await s.locator('#arv [data-p="kesken"]').click();
			await odotaTt("Video · Kesken");
			assert.equal((await ui("/ui/bookmark/" + oma.id)).progress, "kesken");
			await s.locator('#arv [data-p="kesken"]').click();
			await odotaTt("Video");
			assert.equal((await ui("/ui/bookmark/" + oma.id)).progress, null);
		});
		await testi("epäonnistunut tallennus ei muuta korttia ja kertoo siitä", async () => {
			await s.route("**/ui/bookmark/*/media", (r) => r.fulfill({ status: 500, contentType: "application/json", body: '{"error":"x"}' }));
			try {
				await s.locator('#arv [data-m="podcast"]').click();
				await s.waitForFunction(() => document.querySelector("#arve").textContent.trim() !== "");
				const n = await s.evaluate((v) => ({ tt: document.querySelector(v).textContent, valittu: [...document.querySelectorAll("#arv [data-m].on")].map((e) => e.dataset.m), viesti: document.querySelector("#arve").textContent }), TT);
				assert.deepEqual(n, { tt: "Video", valittu: ["video"], viesti: "Tallennus ei onnistunut" });
			} finally {
				await s.unroute("**/ui/bookmark/*/media");
			}
			await s.locator('#arv [data-m="artikkeli"]').click();
			await odotaTt("Artikkeli");
			assert.equal(await s.evaluate(() => document.querySelector("#arve").textContent), "", "virhe poistuu onnistuneen tallennuksen jälkeen");
			await s.locator("#arv .x").click();
			assert.equal(await s.evaluate(() => document.querySelector("#arv").hidden), true);
		});
		await testi("korttipaneelin tyyppinappi avaa arviopaneelin sen päälle (Tänään)", async () => {
			await avaa(s, "/", "#hylly .rrow");
			await s.locator("#hylly .rrow").first().click();
			await s.waitForSelector("#ks:not([hidden]) .tt");
			await s.locator("#ks .tt").click();
			await s.waitForSelector("#arv:not([hidden])");
			const paalla = await s.evaluate(() => { const r = document.querySelector("#arvt").getBoundingClientRect(); return !!document.elementFromPoint(r.left + 20, r.top + r.height / 2).closest("#arv"); });
			assert.equal(paalla, true);
		});
		await ctx.close();
		await testi("paneeli mahtuu pienelle näytölle (320 × 568)", async () => {
			const k = await konteksti({ leveys: 320, korkeus: 568 });
			try {
				await avaa(k.sivu, "/kirjasto", "#out .tt");
				await k.sivu.locator("#out .tt").first().click();
				await k.sivu.waitForSelector("#arv:not([hidden])");
				const n = await k.sivu.evaluate(() => { const r = document.querySelector("#arv .sp").getBoundingClientRect(); return { yla: Math.round(r.top), ala: Math.round(r.bottom), ikkuna: innerHeight, leveys: document.documentElement.scrollWidth <= document.documentElement.clientWidth, napit: Math.min(...[...document.querySelectorAll("#arv [data-m]")].map((e) => Math.round(e.getBoundingClientRect().height))) }; });
				assert.ok(n.yla >= 0 && n.ala <= n.ikkuna && n.leveys, JSON.stringify(n));
				assert.ok(n.napit >= 44, "tyyppinapin korkeus " + n.napit);
				await k.sivu.locator("#arv .x").scrollIntoViewIfNeeded();
				await k.sivu.locator("#arv .x").click();
				assert.equal(await k.sivu.evaluate(() => document.querySelector("#arv").hidden), true);
			} finally {
				await k.ctx.close();
			}
		});
	}

	ryhma("viimeistely", "Viimeistely: auditoinnin löydökset");
	if (!ohita) {
		const { readFileSync, readdirSync } = await import("node:fs");
		const polkuOf = (nimi) => SIVUT.find(([n]) => n === nimi)[1];
		const { ctx, sivu: s } = await konteksti();
		const mitat = [];
		for (const [nimi, polku, , odota] of SIVUT) {
			await avaa(s, polku, odota);
			mitat.push([nimi, await s.evaluate(viimeistelyLuotain)]);
		}
		const kooste = (avain) => mitat.filter(([, m]) => m[avain].length).map(([nimi, m]) => [nimi, m[avain]]);
		await testi("viivakuvakkeilla on yksi paksuus (1,75) ja koko (16, 18 tai 22 px)", () => assert.deepEqual(kooste("kuvakkeet"), []));
		await testi("pienet otsikkorivit ovat samaa kokoa (11 px, väli 0,12 em)", () => assert.deepEqual(kooste("kickerit"), []));
		await testi("pienessä tekstissä ei ole negatiivista merkkiväliä", () => assert.deepEqual(kooste("merkkivali"), []));
		await testi("pyöristykset ovat asteikolta 2–16 px tai pilleri", () => assert.deepEqual(kooste("pyoristys"), []));
		await testi("siirtymät käyttävät yhtä kaarta", () => assert.deepEqual(kooste("kaari"), []));
		await testi("koristekuvakkeet on piilotettu ruudunlukijalta", () => assert.deepEqual(kooste("piilo"), []));
		await testi("lähdekoodissa ei ole transition: all eikä leveyden animointia", () => {
			const osumat = readdirSync("src").filter((f) => f.endsWith(".ts")).flatMap((f) => readFileSync("src/" + f, "utf8").split("\n").map((r, i) => [f + ":" + (i + 1), r]).filter(([, r]) => /transition:\s*(all|width|height|[^;}]*\b(width|height)\b)/.test(r)).map(([k]) => k));
			assert.deepEqual(osumat, []);
		});
		await testi("näppäimistöllä kohdistettu linkki ja nappi saavat kehän", async () => {
			const levea = await konteksti({ leveys: 1280, korkeus: 800 });
			try {
				for (const [polku, odota] of [["/kirjasto", "#out .bm"], [polkuOf("Tutkimus"), "#tx h2"], ["/pistokoe", "#app a"]]) {
					await avaa(levea.sivu, polku, odota);
					const kehat = [];
					for (let i = 0; i < 4; i++) {
						await levea.sivu.keyboard.press("Tab");
						kehat.push(await levea.sivu.evaluate(() => { const e = document.activeElement, c = getComputedStyle(e); return e.tagName === "INPUT" ? "kenttä" : `${c.outlineStyle} ${c.outlineWidth}`; }));
					}
					assert.deepEqual(kehat.filter((k) => k !== "kenttä" && k !== "solid 2px"), [], polku + ": " + kehat.join(", "));
					assert.ok(kehat.includes("solid 2px"), polku);
				}
			} finally {
				await levea.ctx.close();
			}
		});
		await testi("vähennetty liike poistaa siirtymät ja animaatiot", async () => {
			const k = await konteksti();
			await k.ctx.close();
			const hidas = await selain.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", locale: "fi-FI" });
			await hidas.addCookies([{ ...evaste, domain: new URL(OSOITE).hostname, path: "/", httpOnly: true, secure: false, sameSite: "Lax" }]);
			const sivu = await hidas.newPage();
			try {
				await avaa(sivu, "/kirjasto", "#out .bm");
				const pisin = await sivu.evaluate(() => Math.max(0, ...[...document.querySelectorAll("body *")].flatMap((e) => { const c = getComputedStyle(e); return [...c.transitionDuration.split(","), ...c.animationDuration.split(",")].map(parseFloat); })));
				assert.ok(pisin <= 0.001, "pisin kesto " + pisin + " s");
			} finally {
				await hidas.close();
			}
		});
		await testi("yksi poiminta taipuu oikein", async () => {
			await avaa(s, "/lue/" + oma.id, "#np");
			assert.equal(await s.evaluate(() => document.querySelector("#np").textContent), "0 poimintaa");
			const q = await ui("/ui/quotes", { method: "POST", body: { text: "Juuri se hidastuminen on koko asian ydin", bookmarkId: oma.id } });
			try {
				await avaa(s, "/lue/" + oma.id, "#np");
				await s.waitForFunction(() => document.querySelector("#np").textContent !== "0 poimintaa");
				assert.equal(await s.evaluate(() => document.querySelector("#np").textContent), "1 poiminta");
			} finally {
				const id = q.id || (q.quote && q.quote.id);
				if (id) await ui(`/ui/quotes/${id}/delete`, { method: "POST" }).catch(() => {});
			}
		});
		await testi("arvio 0 on kortissa perehdy eikä lukematta", async () => {
			await ui(`/ui/bookmark/${oma.id}/rating`, { method: "POST", body: { rating: 0 } });
			await avaa(s, "/kirjasto", `#out .ft[data-id="${oma.id}"]`);
			const n = await s.evaluate((id) => { const ft = document.querySelector(`#out .ft[data-id="${id}"]`); return { nimi: ft.querySelector(".lbl").textContent, vihje: ft.querySelector(".pz").getAttribute("title") }; }, oma.id);
			assert.equal(n.nimi, "perehdy");
			assert.doesNotMatch(n.vihje, /Lukematta/);
			await ui(`/ui/bookmark/${oma.id}/rating`, { method: "POST", body: { rating: null } });
		});
		await testi("kosketuskohteet ovat riittävän isoja", async () => {
			const pienin = (valitsin) => s.evaluate((v) => { const k = [...document.querySelectorAll(v)].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height); return k.length ? Math.round(Math.min(...k.map((r) => Math.min(r.width, r.height)))) : null; }, valitsin);
			const liian = [];
			const tarkista = async (polku, odota, rajat) => {
				await avaa(s, polku, odota);
				for (const [v, raja] of rajat) { const p = await pienin(v); if (p === null || p < raja) liian.push(`${polku} ${v}: ${p} < ${raja}`); }
			};
			await tarkista("/kirjasto", "#out .bm", [["#lists button", 36], ["#media button", 32], ["#out .pz", 32], ["#out .stars button", 36], ["#out .q", 32], ["header .ico", 40], ["nav.paanavi a, nav.paanavi button", 44]]);
			await tarkista("/", "#hylly .arv", [["#hylly .arv", 32]]);
			await tarkista("/tutkimukset", "#chips button", [["#chips button", 36], ["nav.alanavi a", 44]]);
			await tarkista("/konseptit", "#chips button", [["#chips button", 36]]);
			await tarkista("/poiminnat", "#out .qt", [["#tabs button", 36], ["#out .qstar", 36], ["#csave", 40]]);
			assert.deepEqual(liian, []);
		});
		await testi("sivun reunus on 16 px puhelimessa", async () => {
			const vaarat = [];
			const tarkista = async (polku, odota, kohteet) => {
				await avaa(s, polku, odota);
				for (const [v, tapa] of kohteet) {
					const x = await s.evaluate(([vv, t]) => { const e = document.querySelector(vv); if (!e) return null; const r = e.getBoundingClientRect(), c = getComputedStyle(e); return Math.round(t === "sisä" ? r.left + parseFloat(c.paddingLeft) + parseFloat(c.borderLeftWidth) : r.left); }, [v, tapa]);
					if (x !== 16) vaarat.push(`${polku} ${v}: ${x}`);
				}
			};
			await tarkista("/", "#hylly .shelf", [["header .brand", "reuna"], ["#hylly .pkb", "reuna"], ["#hylly .shelf h2", "reuna"], ["#hylly .shelf .row > :first-child", "reuna"], ["#hylly .shelf .list > :first-child", "reuna"]]);
			await tarkista("/kirjasto", "#out .bm", [["#allh", "sisä"], ["#lists button", "reuna"], ["#media button", "reuna"], ["#stats", "sisä"], ["#out .bm", "reuna"]]);
			await tarkista("/tutkimukset", "#lista .tko", [["main h1", "reuna"], ["#chips button", "reuna"], ["nav.alanavi a", "reuna"]]);
			await tarkista("/konseptit", "#chips button", [["main h1", "reuna"], ["#chips button", "reuna"]]);
			await tarkista("/poiminnat", "#out .qt", [["#out .qt", "reuna"], ["#tabs button", "reuna"]]);
			await tarkista("/pistokoe", "#app h1", [["#app h1", "reuna"], ["nav.alanavi a", "reuna"]]);
			await tarkista(polkuOf("Pistokoe"), "#app h1", [["#app h1", "reuna"], ["header .paluu", "reuna"]]);
			await tarkista(polkuOf("Tutkimus"), "#tx h2", [["#top h1", "reuna"]]);
			await tarkista(polkuOf("Konsepti"), "h1", [["main h1", "reuna"]]);
			await tarkista(polkuOf("Lukija"), "h1", [["main h1", "reuna"]]);
			await tarkista(polkuOf("Litteraatti"), ".lt h1", [[".lt h1", "reuna"]]);
			await tarkista(polkuOf("Kirja"), "h1", [[".hero", "reuna"]]);
			assert.deepEqual(vaarat, []);
		});
		await testi("pistokoepalkki ei ulotu reunasta reunaan", async () => {
			await avaa(s, "/", "#hylly .pkb");
			const r = await s.evaluate(() => { const b = document.querySelector("#hylly .pkb").getBoundingClientRect(); return [Math.round(b.left), Math.round(innerWidth - b.right)]; });
			assert.deepEqual(r, [16, 16]);
		});
		await testi("kirjan selän nimi ei leikkaudu ja väri on sama hyllyssä ja kirjasivulla", async () => {
			await avaa(s, "/", "#hylly .spine");
			const selat = await s.evaluate(() => [...document.querySelectorAll("#hylly .spine")].map((e) => { const st = e.querySelector(".st"); return { href: e.getAttribute("href"), vari: getComputedStyle(e).backgroundColor, teksti: getComputedStyle(e).color, yli: st.scrollWidth - st.clientWidth, himmea: getComputedStyle(e.querySelector(".sa")).opacity }; }));
			assert.ok(selat.length >= 2, "demodatassa on kaksi kirjaa kesken");
			assert.deepEqual(selat.filter((x) => x.yli > 0).map((x) => x.href + " +" + x.yli), []);
			assert.deepEqual(selat.filter((x) => x.himmea !== "1").map((x) => x.href), [], "tekijän nimi täydellä värillä");
			for (const x of selat) {
				await avaa(s, x.href, ".spine");
				const k = await s.evaluate(() => { const e = document.querySelector(".spine"); return { vari: getComputedStyle(e).backgroundColor, teksti: getComputedStyle(e).color }; });
				assert.deepEqual(k, { vari: x.vari, teksti: x.teksti }, x.href);
			}
			// Pitkä sana ei mahdu selän leveyteen. Se saa katketa vain tavurajalta
			// ja tavuviivalla, ei keskeltä tavua (11.12.2026: "Itsetutkisk eluja").
			await avaa(s, "/", "#hylly .spine");
			const nimet = await s.evaluate(() => [...document.querySelectorAll("#hylly .spine .st")].map((e) => e.textContent));
			const pitka = nimet.find((t) => t.replace(/\u00AD/g, "") === "Itsetutkiskeluja");
			assert.ok(pitka, "demodatassa on Itsetutkiskeluja: " + JSON.stringify(nimet));
			assert.equal(pitka.split("\u00AD").join("-"), "It-se-tut-kis-ke-lu-ja");
			assert.deepEqual(nimet.filter((t) => /(^|\s)\S{0,8}\u00AD/.test(t.split(/\s+/).filter((w) => w.replace(/\u00AD/g, "").length < 10).join(" "))), [], "lyhyitä sanoja ei tavuteta");
			const lum = (c) => { const [r, g, b] = c.match(/\d+/g).map(Number).map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
			for (const x of selat) { const [a, b] = [lum(x.vari), lum(x.teksti)].sort((p, q) => q - p); assert.ok((a + 0.05) / (b + 0.05) >= 4.5, x.href + " kontrasti " + ((a + 0.05) / (b + 0.05)).toFixed(2)); }
		});
		await testi("ilmoitukset luetaan ruudunlukijalle", async () => {
			const puuttuu = [];
			for (const [polku, odota, v] of [[polkuOf("Tutkimus"), "#tx h2", "#toast"], [polkuOf("Konsepti"), "h1", "#toast"], [polkuOf("Lukija"), "h1", "#toast"], [polkuOf("Litteraatti"), ".lt h1", "#toast"], [polkuOf("Pistokoe"), "#app h1", "#toast"], [polkuOf("Kirja"), "h1", "#tila"], ["/kirjasto", "#out .bm", "#addmsg"], ["/poiminnat", "#out .qt", "#cmsg"]]) {
				await avaa(s, polku, odota);
				if ((await s.evaluate((vv) => { const e = document.querySelector(vv); return e && e.getAttribute("role"); }, v)) !== "status") puuttuu.push(polku + " " + v);
			}
			assert.deepEqual(puuttuu, []);
		});
		await testi("lainausmerkit ovat suomalaiset ja erotinpiste ei aloita riviä", async () => {
			await avaa(s, "/poiminnat", "#out .qt:not(.oma) .tx");
			const n = await s.evaluate(() => ({ lainaus: document.querySelector("#out .qt:not(.oma) .tx").textContent, irtopisteet: [...document.querySelectorAll("#out .mt > *")].filter((e) => e.textContent.trim() === "·").length, osia: document.querySelectorAll("#out .mt > *").length }));
			assert.match(n.lainaus, /^”.*”$/s);
			assert.ok(n.osia > 0);
			assert.equal(n.irtopisteet, 0);
			// Piste näkyy vain kahden samalla rivillä olevan osan välissä: ei rivin
			// alussa eikä lopussa, vaikka rivi vaihtuisi (kapea 320 px näyttö).
			for (const leveys of [390, 320]) {
				await s.setViewportSize({ width: leveys, height: 844 });
				await avaa(s, "/poiminnat", "#out .qt .mt .os");
				const viat = await s.evaluate(() => {
					const viat = [];
					for (const mt of document.querySelectorAll(".mt")) {
						const osat = [...mt.querySelectorAll(":scope > .os")];
						if (osat.length !== mt.children.length) viat.push("osa ilman .os-kehystä: " + mt.textContent.slice(0, 40));
						const rivit = new Map();
						for (const o of osat) {
							if (getComputedStyle(o, "::after").content !== "none") viat.push("piste osan perässä: " + o.textContent.slice(0, 30));
							const r = o.getBoundingClientRect();
							const y = Math.round(r.top + r.height / 2);
							const avain = [...rivit.keys()].find((k) => Math.abs(k - y) < 8) ?? y;
							rivit.set(avain, [...(rivit.get(avain) || []), o]);
						}
						for (const rivi of rivit.values()) {
							rivi.sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
							rivi.forEach((o, i) => {
								const cs = getComputedStyle(o, "::before");
								if (cs.content !== '"·"') return viat.push("osalta puuttuu piste: " + o.textContent.slice(0, 30));
								// Osuuko pisteen kohta tähän osaan, vai onko se leikattu pois?
								o.scrollIntoView({ block: "center" });
								const r = o.getBoundingClientRect();
								const osuma = document.elementFromPoint(r.left + parseFloat(cs.left) + 1, r.top + r.height / 2);
								const nakyy = !!osuma && o.contains(osuma);
								if (i === 0 && nakyy) viat.push("piste rivin alussa: " + o.textContent.slice(0, 30));
								if (i > 0 && !nakyy) viat.push("piste puuttuu välistä: " + o.textContent.slice(0, 30));
							});
						}
					}
					return viat;
				});
				assert.deepEqual(viat, [], leveys + " px");
			}
			await s.setViewportSize({ width: 390, height: 844 });
		});
		await testi("murtoluvut kirjoitetaan ilman välejä ja luvut ovat tasalevyisiä", async () => {
			await avaa(s, polkuOf("Pistokoe"), "#app .vn, #app .score");
			const n = await s.evaluate(() => ({ vn: document.querySelector("#app .vn") ? document.querySelector("#app .vn").textContent : null }));
			if (n.vn) assert.match(n.vn, /^Väite \d+\/\d+/);
			await avaa(s, polkuOf("Kirja"), "#prog");
			await s.waitForFunction(() => document.querySelector("#prog").textContent.trim() !== "");
			assert.match(await s.evaluate(() => document.querySelector("#prog").textContent), /^\d+\/\d+ osiota täytetty$/);
			await avaa(s, "/kirjasto", "#out .bm");
			await s.waitForFunction(() => document.querySelector("#stats").textContent.trim() !== "");
			assert.match(await s.evaluate(() => getComputedStyle(document.querySelector("#stats")).fontVariantNumeric), /tabular-nums/);
			// Määrä on napeissa samalla tavalla kuin tyyppirivillä ("Artikkelit 14"), ei sulkeissa.
			await s.waitForFunction(() => document.querySelectorAll("#lists button").length > 3);
			const napit = await s.evaluate(() => [...document.querySelectorAll("#lists button, #media button")].map((b) => b.textContent));
			assert.deepEqual(napit.filter((t) => /[()]/.test(t)), []);
			assert.ok(napit.some((t) => /^Kesken \d+$/.test(t)), JSON.stringify(napit));
		});
		await testi("asennussivulta pääsee takaisin", async () => {
			await avaa(s, "/asennus", "h1");
			assert.ok(await s.evaluate(() => !!document.querySelector('a[href="/"]')));
		});
		await ctx.close();
	}

	// Koko haaran katselmoinnin (11.12.2026) löydökset: jokaisella on testi, joka
	// epäonnistui ennen korjausta.
	ryhma("katselmus", "Katselmoinnin löydökset");
	if (!ohita) {
		const polkuOf = (nimi) => SIVUT.find(([n]) => n === nimi)[1];
		const omat = [];
		const luo = async (nimi, arvio) => {
			const url = "https://example.com/ilme-savutesti-" + Date.now() + "-" + omat.length;
			await api("/api/import", { method: "POST", body: { bookmarks: [{ url, title: nimi, excerpt: OTE, summary: "Testin oma tallennus." }] } });
			const b = (await api("/api/export")).bookmarks.find((x) => x.url === url);
			assert.ok(b, "testitallennus syntyi: " + nimi);
			omat.push(b.id);
			if (arvio != null) await ui(`/ui/bookmark/${b.id}/rating`, { method: "POST", body: { rating: arvio } });
			return b;
		};
		const palvelimelta = async (id) => (await api("/api/export")).bookmarks.find((x) => x.id === id) ?? null;
		const kohdistus = (sivu) => sivu.evaluate(() => { const a = document.activeElement; return { arv: !!a.closest("#arv"), ks: !!a.closest("#ks"), luokka: a.classList[0] || a.tagName, id: a.dataset.id || null, ksis: !!a.closest("#ksis") }; });
		try {
			await testi("tutkimuksen jakosivu käyttää teeman kirjasimia", async () => {
				const { ctx, sivu } = await konteksti({ leveys: 900 });
				await avaa(sivu, polkuOf("Tutkimus") + "/jaa", "h1");
				const n = await sivu.evaluate(() => {
					const cs = (v) => { const e = document.querySelector(v); return e ? getComputedStyle(e) : null; };
					const eka = (c) => (c ? c.fontFamily.split(",")[0].replace(/["']/g, "").trim() : null);
					const b = cs("body"), h = cs("h1"), t = cs(".tool"), l = cs(".src");
					return { body: eka(b), bodyKoko: b.fontSize, h1: eka(h), h1Koko: h.fontSize, h1Paino: h.fontWeight, tool: eka(t), toolKoko: t && t.fontSize, src: eka(l), srcKoko: l && l.fontSize };
				});
				await ctx.close();
				assert.deepEqual(n, { body: "Literata", bodyKoko: "16px", h1: "Literata", h1Koko: "34px", h1Paino: "600", tool: "DM Sans", toolKoko: "14px", src: "DM Sans", srcKoko: "14px" });
			});
			await testi("konseptin kuvagalleria ei vieritä sivua vaakasuunnassa", async () => {
				const kon = (await ui("/ui/konseptit?tyyppi=konsepti&limit=12")).konseptit;
				let gallerioita = 0;
				const yli = [];
				for (const leveys of [390, 320]) {
					const k = await konteksti({ leveys, korkeus: 700 });
					for (const c of kon) {
						await avaa(k.sivu, "/konsepti/" + c.id, "h1");
						await k.sivu.waitForTimeout(250);
						const m = await k.sivu.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth, !!document.querySelector("#gal .gl")]);
						if (m[2]) gallerioita++;
						if (m[0] > m[1]) yli.push(`${c.nimi} ${leveys}: ${m[0]} > ${m[1]}`);
					}
					await k.ctx.close();
				}
				assert.ok(gallerioita > 0, "demodatassa on konsepti, jolla on galleria");
				assert.deepEqual(yli, []);
			});
			await testi("kortin tyyppinappi on vähintään 32 px ja sen alleviivaus erottuu", async () => {
				const { ctx, sivu } = await konteksti();
				await avaa(sivu, "/kirjasto", "#out .tt");
				const n = await sivu.evaluate(() => { const k = [...document.querySelectorAll("#out .tt")]; const r = k.map((e) => e.getBoundingClientRect()); const cs = getComputedStyle(k[0]); return { pienin: Math.round(Math.min(...r.map((x) => Math.min(x.width, x.height)))), viiva: cs.textDecorationColor, mut: getComputedStyle(document.documentElement).getPropertyValue("--mut").trim() }; });
				await ctx.close();
				assert.ok(n.pienin >= 32, "pienin mitta " + n.pienin);
				assert.equal(n.viiva, rgb(n.mut));
			});
			await testi("arviopaneeli ottaa kohdistuksen, pitää sen ja palauttaa sen avaajaan", async () => {
				const k = await konteksti({ leveys: 1280, korkeus: 800 });
				const TT = `#out .tt[data-id="${oma.id}"]`;
				try {
					await avaa(k.sivu, "/kirjasto", TT);
					await k.sivu.focus(TT);
					await k.sivu.keyboard.press("Enter");
					await k.sivu.waitForSelector("#arv:not([hidden])");
					assert.equal((await kohdistus(k.sivu)).arv, true, "kohdistus siirtyy paneeliin");
					const ulkona = [];
					for (let i = 0; i < 30; i++) { await k.sivu.keyboard.press(i % 7 === 6 ? "Shift+Tab" : "Tab"); if (!(await kohdistus(k.sivu)).arv) ulkona.push(i); }
					assert.deepEqual(ulkona, [], "Tab pysyy paneelissa");
					await k.sivu.keyboard.press("Escape");
					assert.equal(await k.sivu.evaluate(() => document.querySelector("#arv").hidden), true);
					assert.deepEqual(await kohdistus(k.sivu), { arv: false, ks: false, luokka: "tt", id: oma.id, ksis: false }, "Esc palauttaa kohdistuksen avaajaan");
					// Tila vaihtuu näppäimistöllä: lista piirtyy uudelleen, paneeli pysyy auki ja kohdistus siinä.
					await k.sivu.keyboard.press("Enter");
					await k.sivu.waitForSelector("#arv:not([hidden])");
					await k.sivu.focus('#arv [data-p="kesken"]');
					await k.sivu.keyboard.press("Enter");
					await k.sivu.waitForFunction((v) => document.querySelector(v).textContent.includes("Kesken"), TT);
					assert.equal((await kohdistus(k.sivu)).arv, true, "kohdistus pysyy paneelissa tilan vaihdon jälkeen");
					// Arvio sulkee paneelin: kohdistus palaa uudelleen piirrettyyn nappiin.
					await k.sivu.focus('#arv [data-r="2"]');
					await k.sivu.keyboard.press("Enter");
					await k.sivu.waitForFunction(() => document.querySelector("#arv").hidden);
					assert.deepEqual(await kohdistus(k.sivu), { arv: false, ks: false, luokka: "tt", id: oma.id, ksis: false }, "valinta palauttaa kohdistuksen avaajaan");
				} finally {
					await k.ctx.close();
					await ui(`/ui/bookmark/${oma.id}/rating`, { method: "POST", body: { rating: null } });
					await ui(`/ui/bookmark/${oma.id}/progress`, { method: "POST", body: { progress: null } });
				}
			});
			await testi("korttipaneeli toimii näppäimistöllä ja Esc sulkee vain päällimmäisen", async () => {
				const k = await konteksti({ leveys: 1280, korkeus: 800 });
				try {
					await avaa(k.sivu, "/", "#hylly .rrow");
					const rivi = await k.sivu.evaluate(() => document.querySelector("#hylly .rrow").dataset.id);
					await k.sivu.focus("#hylly .rrow");
					await k.sivu.keyboard.press("Enter");
					await k.sivu.waitForSelector("#ks:not([hidden]) #ksis .bm");
					assert.equal((await kohdistus(k.sivu)).ks, true, "kohdistus siirtyy korttipaneeliin");
					const ulkona = [];
					for (let i = 0; i < 30; i++) { await k.sivu.keyboard.press(i % 7 === 6 ? "Shift+Tab" : "Tab"); if (!(await kohdistus(k.sivu)).ks) ulkona.push(i); }
					assert.deepEqual(ulkona, [], "Tab pysyy korttipaneelissa");
					await k.sivu.focus("#ksis .tt");
					await k.sivu.keyboard.press("Enter");
					await k.sivu.waitForSelector("#arv:not([hidden])");
					assert.equal((await kohdistus(k.sivu)).arv, true);
					await k.sivu.keyboard.press("Escape");
					assert.deepEqual(await k.sivu.evaluate(() => [document.querySelector("#arv").hidden, document.querySelector("#ks").hidden]), [true, false], "Esc sulkee vain arviopaneelin");
					assert.deepEqual(await kohdistus(k.sivu), { arv: false, ks: true, luokka: "tt", id: rivi, ksis: true }, "kohdistus palaa korttipaneelin nappiin");
					await k.sivu.keyboard.press("Escape");
					assert.equal(await k.sivu.evaluate(() => document.querySelector("#ks").hidden), true);
					assert.deepEqual(await kohdistus(k.sivu), { arv: false, ks: false, luokka: "rrow", id: rivi, ksis: false }, "Esc palauttaa kohdistuksen hyllyn riviin");
				} finally {
					await k.ctx.close();
				}
			});
			await testi("poisto korttipaneelista sulkee paneelin ja päivittää hyllyt (Tänään)", async () => {
				const b = await luo("Ilmeen savutesti poistokoe", 3);
				const { ctx, sivu } = await konteksti();
				try {
					const HYLLYSSA = `#hylly .arv[data-id="${b.id}"]`;
					await avaa(sivu, "/", HYLLYSSA);
					await sivu.evaluate((id) => window.kortille({ preventDefault() {} }, id), b.id);
					await sivu.waitForSelector("#ks:not([hidden]) #ksis .bm");
					const poista = sivu.locator("#ksis button.q", { hasText: "Poista" });
					await poista.click();
					await poista.click();
					await sivu.waitForFunction(() => document.querySelector("#ks").hidden);
					assert.equal(await sivu.evaluate(() => document.body.style.overflow), "", "sivun vieritys vapautuu");
					await sivu.waitForFunction((v) => !document.querySelector(v), HYLLYSSA);
					assert.equal(await palvelimelta(b.id), null, "tallennus on poistettu");
				} finally {
					await ctx.close();
				}
			});
			await testi("arvio pysyy ajan tasalla, kun Tänään vaihtuu Kirjastoksi", async () => {
				const b = await luo("Ilmeen savutesti helmikoe", 3);
				const { ctx, sivu } = await konteksti();
				try {
					await avaa(sivu, "/", `#hylly .arv[data-id="${b.id}"]`);
					await sivu.locator("#q").fill("helmikoe");
					await sivu.waitForFunction(() => location.pathname === "/kirjasto");
					const RIVI = `#out .ft[data-id="${b.id}"]`;
					await sivu.waitForSelector(RIVI);
					// Kolmas tähti uudelleen poistaa arvion listassa.
					await sivu.locator(RIVI + " .stars button").nth(2).click();
					await sivu.waitForFunction((v) => document.querySelector(v + " .lbl").textContent === "arvioi", RIVI);
					await sivu.locator(`#out .tt[data-id="${b.id}"]`).click();
					await sivu.waitForSelector("#arv:not([hidden])");
					assert.deepEqual(await sivu.evaluate(() => [...document.querySelectorAll("#arv [data-r].on")].map((e) => e.dataset.r)), [], "paneeli ei näytä vanhaa arviota");
					await sivu.locator('#arv [data-r="3"]').click();
					await sivu.waitForFunction(() => document.querySelector("#arv").hidden);
					assert.equal((await palvelimelta(b.id)).rating, 3, "valinta tallentuu eikä poista arviota");
				} finally {
					await ctx.close();
				}
			});
			await testi("tähti korttipaneelissa päivittää hyllyn merkinnän (Tänään)", async () => {
				const b = await luo("Ilmeen savutesti tähtikoe", 3);
				const { ctx, sivu } = await konteksti();
				try {
					const MERKKI = `#hylly .arv[data-id="${b.id}"]`;
					await avaa(sivu, "/", MERKKI);
					assert.equal(await sivu.evaluate((v) => document.querySelector(v).textContent, MERKKI), "★★★");
					await sivu.evaluate((id) => window.kortille({ preventDefault() {} }, id), b.id);
					await sivu.waitForSelector("#ks:not([hidden]) #ksis .bm");
					await sivu.locator("#ksis .stars button").nth(1).click();
					await sivu.waitForFunction(() => document.querySelector("#ksis .lbl").textContent !== "helmi");
					assert.equal((await palvelimelta(b.id)).rating, 2);
					assert.equal(await sivu.evaluate((v) => document.querySelector(v).textContent, MERKKI), "★★", "hyllyn merkintä seuraa arviota");
					await sivu.locator("#ks .ksulje").click();
					await sivu.locator(MERKKI).click();
					await sivu.waitForSelector("#arv:not([hidden])");
					assert.deepEqual(await sivu.evaluate(() => [...document.querySelectorAll("#arv [data-r].on")].map((e) => e.dataset.r)), ["2"], "arviopaneeli näyttää uuden arvion");
				} finally {
					await ctx.close();
				}
			});
			await testi("paneelien korkeus seuraa näkyvää aluetta (dvh)", async () => {
				const { ctx, sivu } = await konteksti();
				await avaa(sivu, "/kirjasto", "#out .bm");
				// CSSOM pitää viimeisen kelvollisen arvon: vh on varalla vanhoille selaimille, dvh voittaa.
				const n = await sivu.evaluate(() => { const o = []; for (const sh of document.styleSheets) { let rs; try { rs = sh.cssRules; } catch { continue; } const kay = (lista) => { for (const r of lista) { if (r.cssRules && !r.selectorText) kay(r.cssRules); else if (r.selectorText && /\.(sp|kp)\b/.test(r.selectorText) && r.style.maxHeight) o.push(r.selectorText + " " + r.style.maxHeight); } }; kay(rs); } return o; });
				await ctx.close();
				assert.ok(n.length >= 2, JSON.stringify(n));
				assert.deepEqual(n.filter((x) => !/dvh$/.test(x)), []);
			});
			await testi("tiedoston lisäys Tänään-sivulla näyttää uuden kortin Kirjastossa", async () => {
				const nimi = "ilme-savutesti-" + Date.now() + ".txt";
				const { ctx, sivu } = await konteksti({ leveys: 1280, korkeus: 800 });
				try {
					await avaa(sivu, "/", "#hylly .shelf");
					await sivu.locator("nav.paanavi .plus").click();
					await sivu.locator("#file").setInputFiles({ name: nimi, mimeType: "text/plain", buffer: Buffer.from("Ilmeen savutestin tiedosto.") });
					await sivu.waitForFunction(() => location.pathname === "/kirjasto");
					await sivu.waitForSelector("#out .bm.new");
					assert.match(await sivu.evaluate(() => document.querySelector("#out .bm.new").textContent), new RegExp(nimi.replace(/[.]/g, "[.]")));
				} finally {
					await ctx.close();
					for (const b of (await api("/api/export")).bookmarks.filter((x) => (x.title || "").includes(nimi) || (x.file_name || "").includes(nimi))) await ui(`/ui/bookmark/${b.id}/delete`, { method: "POST" });
				}
			});
			await testi("uloskirjautuminen toimii joka listasivulta", async () => {
				for (const polku of ["/", "/kirjasto", "/tutkimukset", "/pistokoe"]) {
					const { ctx, sivu } = await konteksti();
					await avaa(sivu, polku, 'header a[href="/logout"]');
					await sivu.locator('header a[href="/logout"]').click();
					await sivu.waitForSelector(".login");
					await avaa(sivu, "/kirjasto", ".login");
					await ctx.close();
				}
			});
		} finally {
			for (const id of omat) await ui(`/ui/bookmark/${id}/delete`, { method: "POST" }).catch(() => {});
		}
	}

	ryhma("lopuksi", "Lopuksi");
	ohita = false;
	await testi("sivuilla ei skriptivirheitä", async () => assert.deepEqual(virheet, []));
} finally {
	await selain.close();
	if (oma) await ui(`/ui/bookmark/${oma.id}/delete`, { method: "POST" }).catch(() => {});
}
console.log(process.exitCode ? "\nEPÄONNISTUI" : `\nOK: ${ok} testiä`);
