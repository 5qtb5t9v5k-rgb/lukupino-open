// Teema (11.12.2026, visuaalisen suunnan vaihe 2 "Yksi ilme"): värit, fontit
// ja perustypografia yhdessä paikassa.
//
// Ennen tätä viidellä sivulla oli oma :root-palettinsa (perustyylit,
// tiedostonäkymä, /asennus, litteraatti, jaettava tutkimus), fonttilinkki oli
// kirjoitettu kymmeneen paikkaan eri painoilla ja oletuskorostus oli sininen.
// Nyt jokainen sivu ottaa nämä tästä eikä määrittele omiaan.
//
// Paletti on Viikko-sivun: paperi, muste, havu ja kulta. Arvot ja niiden
// kontrastit: docs/superpowers/specs/2026-12-11-yksi-ilme-design.md.
//
//   --bg    sivun pohja            --fg    muste
//   --card  kortti, paneeli        --mut   toissijainen teksti (≥ 4,5 myös --soft-pinnalla)
//   --soft  painettu pinta         --acc   linkki ja valinta (havu)
//   --line  hiusviiva              --pri / --on-pri  ensisijainen nappi
//   --star  kulta TÄYTTÖNÄ (tähti tummalla, korostus, oma sana)
//   --star-ink  kulta TEKSTINÄ ja merkkinä paperilla: #e3b341 on paperilla
//               vain 1,75:1, joten vaaleassa teksti ja tähdet ovat tätä.
//   --hl    korostuksen pohja (poiminta tekstissä); alleviiva on --star
//
// Kullalla on yksi tehtävä: omistajan merkki. Koneen kirjoittama teksti on
// mustetta paperilla.
//
// Aina tumma sivu (litteraatti on soitin) saa tummat arvot luokalla
// <html class="tumma">.

type Vari = "bg" | "card" | "soft" | "line" | "fg" | "mut" | "acc" | "pri" | "onPri" | "star" | "starInk" | "ok" | "danger";

export const VARIT: Record<"vaalea" | "tumma", Record<Vari, string>> = {
	vaalea: { bg: "#f6f3ea", card: "#fffdf7", soft: "#ece8da", line: "#e1dccd", fg: "#16221c", mut: "#5d685f", acc: "#2a6249", pri: "#1e3a2f", onPri: "#f6f3ea", star: "#e3b341", starInk: "#855a00", ok: "#1b6e45", danger: "#b3261e" },
	tumma: { bg: "#0f1814", card: "#17241e", soft: "#1d2c25", line: "#2b3b32", fg: "#ecebe2", mut: "#9eaaa2", acc: "#8fc9a9", pri: "#ecebe2", onPri: "#0f1814", star: "#e3b341", starInk: "#e3b341", ok: "#5fcf97", danger: "#f08a80" },
};

const muuttujat = (v: Record<Vari, string>) =>
	`--bg:${v.bg};--card:${v.card};--soft:${v.soft};--line:${v.line};--fg:${v.fg};--mut:${v.mut};--acc:${v.acc};--pri:${v.pri};--on-pri:${v.onPri};--star:${v.star};--star-ink:${v.starInk};--ok:${v.ok};--danger:${v.danger}`;

/** Yksi fonttipyyntö koko sovellukselle. DM Sans ja Literata ovat muuttuvia
 *  (400–700): aiemmin ladattiin vain 400, 500 ja 700, joten koodin 600 piirtyi
 *  700:na. */
export const FONTIT =
	'<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=DM+Sans:opsz,wght@9..40,400..700&family=Literata:ital,opsz,wght@0,7..72,400..700;1,7..72,400&display=swap" rel="stylesheet">';

/** Kirjasinroolit CSS-muuttujina. Omana vakionaan, koska tutkimuksen jako- ja
 *  PDF-sivu ei käytä TEEMA_CSS:ää (se on aina vaalea tuloste) mutta käyttää samoja
 *  rooleja: 11.12.2026 sivun kirjasimet putosivat selaimen oletuksiin, kun
 *  var(--f-ui) ja var(--f-read) eivät olleet siellä määriteltyjä. */
export const KIRJASIMET_CSS = "--f-display:'DM Serif Display',Georgia,serif;--f-read:Literata,Georgia,serif;--f-ui:'DM Sans',-apple-system,system-ui,sans-serif";

/** Värit, kirjasinroolit ja runko. Sivun oma CSS tulee tämän jälkeen. */
export const TEEMA_CSS = `
:root{${muuttujat(VARIT.vaalea)};--hl:color-mix(in srgb,var(--star) 34%,transparent);${KIRJASIMET_CSS};--ease:cubic-bezier(.22,1,.36,1)}
@media(prefers-color-scheme:dark){:root{${muuttujat(VARIT.tumma)};--hl:color-mix(in srgb,var(--star) 22%,transparent)}}
html.tumma{${muuttujat(VARIT.tumma)};--hl:color-mix(in srgb,var(--star) 22%,transparent);color-scheme:dark}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.45 var(--f-ui);-webkit-font-smoothing:antialiased}
button,input,textarea,select{font-family:inherit}
a{color:var(--acc)}
.serif{font-family:var(--f-read)}
.hl{background:var(--hl);box-shadow:inset 0 -2px 0 var(--star);border-radius:2px}
/* Näppäimistön kohdistus näkyy jokaisessa linkissä ja napissa (11.12.2026):
   ennen kehä puuttui kokonaan. Hiirellä tai sormella kehää ei tule. */
:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
/* Vähennetty liike: siirtymät ja animaatiot pois, jos laite pyytää. */
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}
`;

/** Kirjan selän väri nimen mukaan. Sama lista hyllyssä (ui.ts) ja
 *  kirjasivulla (kirja.ts): ennen 11.12.2026 listoja oli kaksi eripituista,
 *  joten sama kirja oli eri värinen eri sivuilla. Oranssi tummennettiin
 *  (#c9542e → #b54627), koska valkoinen teksti ei erottunut siitä (4,2:1).
 *  selka(nimi) palauttaa [pohja, teksti].
 *
 *  tavuta(nimi) lisää vähintään 10 merkin sanoihin pehmeät tavuviivat
 *  suomen perussäännöllä (raja ennen konsonanttia, jota seuraa vokaali).
 *  Selkä on kapea, ja ilman tätä pitkä sana katkesi keskeltä tavua ilman
 *  viivaa ("Itsetutkisk eluja", 11.12.2026): Chromiumissa ei ole suomen
 *  tavutussanastoa, joten hyphens:auto ei auta. Yhdyssanan osien raja voi
 *  osua väärin ("maa-nosa"), mutta viiva näkyy vain, kun sana ei mahdu. */
export const SELKA_JS = "const SPINE=['#1d2b24','#b54627','#e8c95a','#2f4b7c','#6b3f5c','#3d5a4c'];function hue(t){let h=0;for(const c of String(t))h=(h*31+c.charCodeAt(0))%100003;return h}function selka(t){const c=SPINE[hue(t)%SPINE.length];return [c,c==='#e8c95a'?'#1d2b24':'#fbfaf7']}function tavuta(s){const K='bcdfghjklmnpqrstvwxz',V='aeiouyäöå',T=String.fromCharCode(173);return String(s).split(' ').map(function(w){if(w.length<10)return w;let o='';for(let i=0;i<w.length;i++){if(i>1&&i<w.length-1&&K.indexOf(w[i].toLowerCase())>=0&&V.indexOf(w[i+1].toLowerCase())>=0)o+=T;o+=w[i]}return o}).join(' ')}";
