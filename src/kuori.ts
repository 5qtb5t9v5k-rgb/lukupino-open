// Kuori (11.12.2026, visuaalisen suunnan vaihe 2): sivujen yhteinen yläpalkki
// ja navigaatio. Aiemmin etusivun otsakkeessa oli neljä nimetöntä kuvaketta
// (lainausmerkit, lamppu, ruutu, plus) ja jokaisella muulla sivulla oma
// "← Lukupino" -rivinsä, eikä mistään nähnyt, missä osassa sovellusta ollaan.
//
// Neljä nimettyä kohdetta: Tänään · Kirjasto · Opit · Kertaus. Puhelimessa ne
// ovat alapalkki, leveällä näytöllä yläpalkissa, jossa rivin lopussa on myös
// lisäys (+). Puhelimessa plussaa ei ole (12.12.2026): lisäykset tulevat
// jakovalikon pikakomennosta.
// Listasivut saavat päänavigaation (ylapalkki), lukusivut pelkän nimetyn
// paluulinkin (paluupalkki), koska lukiessa palkki veisi tilaa tekstiltä ja
// lukusivujen oma Tallenna poiminnaksi -palkki on samassa kohdassa.
//
// Huom: merkkijonot päätyvät sivujen template-literaaleihin sellaisinaan;
// ei kenoviivoja eikä ${ } -lausekkeita selaimelle menevässä tekstissä.

export type Osio = "tanaan" | "kirjasto" | "opit" | "kertaus";

const OSIOT: [Osio, string, string][] = [
	["tanaan", "Tänään", "/"],
	["kirjasto", "Kirjasto", "/kirjasto"],
	["opit", "Opit", "/tutkimukset"],
	["kertaus", "Kertaus", "/pistokoe"],
];

const ALA = {
	opit: [
		["tutkimukset", "Tutkimukset", "/tutkimukset"],
		["konseptit", "Konseptit", "/konseptit"],
		["poiminnat", "Poiminnat", "/poiminnat"],
	],
	kertaus: [
		["pistokoe", "Pistokoe", "/pistokoe"],
		["viikko", "Viikko", "/viikko"],
	],
} as const;

const viiva = (d: string, koko = 16) =>
	`<svg width="${koko}" height="${koko}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const PLUS = viiva('<path d="M12 5v14M5 12h14"></path>', 18);
const NUOLI = viiva('<path d="M19 12H5M11 6l-6 6 6 6"></path>');
const ULOS = viiva('<path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4"></path><path d="M15 16l4-4-4-4M19 12H9"></path>');
const LAINAUS = `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9.5 6C6.5 6.6 4.5 9 4.5 12.3V18h5.5v-5.5H7.3c.1-2.2 1.2-3.6 3-4.2L9.5 6zm9 0c-3 .6-5 3-5 6.3V18H19v-5.5h-2.7c.1-2.2 1.2-3.6 3-4.2L18.5 6z"></path></svg>`;

/** Lukusivun oikean reunan linkki poimintoihin: korostukset päätyvät sinne. */
export const POIMINNAT_LINKKI = `<a class="ico" href="/poiminnat" title="Poiminnat" aria-label="Poiminnat">${LAINAUS}</a>`;

/** Hakukenttä yläpalkkiin. id on sivun skriptin käyttämä (q tai qs). */
export function hakukentta(id: string, vihje: string): string {
	return `<div class="search">${viiva('<circle cx="11" cy="11" r="6.5"></circle><path d="M20 20l-4.3-4.3"></path>')}<input id="${id}" type="search" placeholder="${vihje}" aria-label="${vihje}" autocomplete="off"></div>`;
}

export const KUORI_CSS = `
header{position:sticky;top:0;z-index:3;background:var(--bg);border-bottom:1px solid var(--line)}
.bar{max-width:820px;margin:0 auto;padding:8px 16px;min-height:56px;display:flex;gap:8px;align-items:center}
.brand{font-size:16px;font-weight:600;white-space:nowrap;color:var(--fg);text-decoration:none;margin-right:4px}
.brand.paluu{display:inline-flex;align-items:center;gap:8px;min-height:40px}
.bar .vali{flex:1}
.ico{display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:10px;color:var(--mut);border:1px solid transparent;text-decoration:none;flex:0 0 auto}
.ico:hover{border-color:var(--line);color:var(--fg)}
.paanavi{display:flex;align-items:center;gap:4px}
.paanavi a[data-osio]{display:flex;align-items:center;justify-content:center;min-height:40px;padding:0 12px;border-radius:10px;color:var(--mut);text-decoration:none;font:500 14px var(--f-ui);white-space:nowrap}
.paanavi a[data-osio]:hover{color:var(--fg);background:var(--soft)}
.paanavi a[aria-current=page]{color:var(--fg);font-weight:700}
.paanavi .plus{display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;margin-left:4px;border:0;border-radius:999px;background:var(--pri);color:var(--on-pri);flex:0 0 auto;cursor:pointer}
.paanavi .plus:hover{opacity:.88}
.alanavi{display:flex;gap:24px;border-bottom:1px solid var(--line);margin:8px 0 0}
.alanavi a{display:flex;align-items:center;min-height:44px;margin-bottom:-1px;border-bottom:2px solid transparent;color:var(--mut);text-decoration:none;font:500 14px var(--f-ui)}
.alanavi a:hover{color:var(--fg)}
.alanavi a[aria-current=page]{color:var(--fg);font-weight:700;border-bottom-color:var(--pri)}
/* Puhelin: päänavigaatio alapalkiksi peukalon alle. Palkki on otsakkeen
   sisällä (z-index 3), joten paneelit (z-index 20) peittävät sen.
   Plussaa ei näytetä puhelimessa (12.12.2026): omistajan palaute oli, että
   se on siellä turha, koska kaikki lisäykset tulevat jakovalikon
   pikakomennosta. Leveässä ikkunassa se jää, koska siellä pikakomentoa ei
   ole. Lisäys aukeaa puhelimessakin osoitteesta /kirjasto#lisaa. */
@media(max-width:759px){
 body.navi{padding-bottom:calc(56px + env(safe-area-inset-bottom))}
 .paanavi{position:fixed;left:0;right:0;bottom:0;gap:0;justify-content:space-around;background:var(--card);border-top:1px solid var(--line);padding:4px 4px calc(4px + env(safe-area-inset-bottom))}
 .paanavi a[data-osio]{flex:1 1 0;min-width:0;min-height:48px;padding:0 4px;font-size:13px}
 .paanavi .plus{display:none}
}
`;

/** Listasivun yläpalkki: nimi, päänavigaatio, haku (valinnainen HTML) ja uloskirjautuminen.
 *  lisaa "paikalla": plus avaa lisäyksen samalla sivulla (toggleAdd), muuten se vie Kirjastoon.
 *  Plus on navigaation viimeisenä ja näkyy vain leveässä ikkunassa.
 *  alla: otsakkeen sisään palkin alle tuleva HTML (lisäyspaneeli). */
export function ylapalkki(osio: Osio, o: { haku?: string; lisaa?: "paikalla"; alla?: string } = {}): string {
	const linkki = ([avain, nimi, href]: [Osio, string, string]) => `<a data-osio="${avain}" href="${href}"${avain === osio ? ' aria-current="page"' : ""}>${nimi}</a>`;
	const plus = o.lisaa === "paikalla" ? `<button type="button" class="plus" onclick="toggleAdd()" aria-label="Lisää" title="Lisää linkki, kirja tai tiedosto">${PLUS}</button>` : `<a class="plus" href="/kirjasto#lisaa" aria-label="Lisää" title="Lisää linkki, kirja tai tiedosto">${PLUS}</a>`;
	return `<header><div class="bar">
 <a class="brand" href="/">Lukupino</a>
 <nav class="paanavi" aria-label="Päänavigaatio">${OSIOT.map(linkki).join("")}${plus}</nav>
 ${o.haku ?? '<span class="vali"></span>'}
 <a class="ico" href="/logout" title="Kirjaudu ulos" aria-label="Kirjaudu ulos">${ULOS}</a>
</div>${o.alla ?? ""}</header>`;
}

/** Lukusivun yläpalkki: nimetty paluulinkki ja valinnainen oikea reuna. */
export function paluupalkki(nimi: string, href: string, oikea = ""): string {
	return `<header><div class="bar">
 <a class="brand paluu" href="${href}">${NUOLI}${nimi}</a><span class="vali"></span>${oikea}
</div></header>`;
}

/** Osion sisäinen navigaatio. Opit: Tutkimukset · Konseptit · Poiminnat. Kertaus: Pistokoe · Viikko. */
export function alanavi(osio: "opit" | "kertaus", valittu: "tutkimukset" | "konseptit" | "poiminnat" | "pistokoe"): string {
	return `<nav class="alanavi" aria-label="${osio === "opit" ? "Opit" : "Kertaus"}">${ALA[osio].map(([avain, nimi, href]) => `<a href="${href}"${avain === valittu ? ' aria-current="page"' : ""}>${nimi}</a>`).join("")}</nav>`;
}
