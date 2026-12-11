// Aihevärit (11.12.2026): aiheella on yksi väri koko sovelluksessa.
//
// Aihe on tallennuksen ensimmäinen lista. Konsepteilla oli omat pastellinsa
// ja tutkimuksilla ei väriä lainkaan; nyt tutkimuskortti, Tutkimukset-sivun
// sirut ja Konseptit käyttävät samaa palettia. Kuusi väriä on nimetty
// suomalaisen luonnon mukaan (visuaalisen suunnan ehdotus 11.12.2026):
//
//   Järvi    AI & agentit            Kaarna  Talous
//   Kanerva  Tuotejohtaminen         Meri    Ajattelu & tuottavuus
//   Puolukka Yrittäjyys & GTM        Kivi    Luettavaa ja listattomat
//
// Muu lista saa yhden viidestä ensimmäisestä nimensä tiivisteen mukaan, joten
// väri pysyy samana, vaikka listoja olisi enemmän kuin värejä.
//
// Luokka asettaa kolme muuttujaa: --ac (piste, viiva), --at (teksti taustalla)
// ja --ak (haalea tausta), sekä --ab (kannen tausta, sama vaaleassa ja
// tummassa: kansi on värillinen pinta, jonka päällä piirros on valkoinen).
//
// Huom: asiakaskoodi on template literalissa, joten siinä ei saa olla
// kenoviivoja eikä dollari-aaltosulkeita.

const LUOKAT = ".a-jarvi,.a-kanerva,.a-puolukka,.a-kaarna,.a-meri,.a-kivi";

export const AIHEET_CSS = `
.a-jarvi{--ac:#2f6db5;--ab:#2f6db5}.a-kanerva{--ac:#8a4f9e;--ab:#8a4f9e}.a-puolukka{--ac:#b23a48;--ab:#b23a48}.a-kaarna{--ac:#8a6238;--ab:#8a6238}.a-meri{--ac:#1f7f7a;--ab:#1f7f7a}.a-kivi{--ac:#68707a;--ab:#68707a}
${LUOKAT}{--at:color-mix(in srgb,var(--ac) 78%,var(--fg));--ak:color-mix(in srgb,var(--ac) 12%,var(--card))}
@media(prefers-color-scheme:dark){.a-jarvi{--ac:#6ea0de;--ab:#285e9d}.a-kanerva{--ac:#b785ca;--ab:#774389}.a-puolukka{--ac:#e0707c;--ab:#9a323f}.a-kaarna{--ac:#c2946a;--ab:#775430}.a-meri{--ac:#4fb3ad;--ab:#1a6c68}.a-kivi{--ac:#98a0a9;--ab:#565d66}
${LUOKAT}{--at:color-mix(in srgb,var(--ac) 82%,var(--fg));--ak:color-mix(in srgb,var(--ac) 20%,var(--card))}}`;

/** aihe(lists) → luokan nimi; aiheNimi(lists) → ensimmäinen lista tai ''. */
export const AIHEET_JS = `function aiheNimi(ls){return String((ls&&ls[0])||'').replace(/^[^A-Za-z0-9ÅÄÖåäö]+/,'')}
function aihe(ls){const l=aiheNimi(ls);if(!l)return 'a-kivi';const T={'AI & agentit':'a-jarvi','Tuotejohtaminen':'a-kanerva','Yrittäjyys & GTM':'a-puolukka','Talous':'a-kaarna','Ajattelu & tuottavuus':'a-meri','Luettavaa':'a-kivi'};if(T[l])return T[l];
 let h=0;for(const c of l)h=(h*31+c.charCodeAt(0))|0;return ['a-jarvi','a-kanerva','a-puolukka','a-kaarna','a-meri'][Math.abs(h)%5]}`;
