// Oma lista -sivu (20.12.2026): /omalista/:id näyttää omistajan kokoaman
// listan järjestyksessä, esim. kuuntelulistan Spotify-jaksoista. Lista
// täytetään agentilla (MCP add-to-playlist); sivulla ei muokata.
//
// Podcast, video ja muut avautuvat lähteessään (Spotify, YouTube) uuteen
// välilehteen, artikkeli Lukupinon lukunäkymään (/lue/:id), jos sen teksti on
// haettu; muuten lähteeseen. Data:
// /ui/omalista/:id (src/omatlistat.ts).
//
// Huom: asiakaskoodi on template literalissa, joten siinä ei saa olla
// kenoviivoja eikä dollari-aaltosulkeita.

import { ICON_LINKS } from "./icon";
import { FONTIT } from "./teema";
import { KPL_JS } from "./kieli";
import { paluupalkki } from "./kuori";

export function omaListaSivu(css: string): string {
	return `<!doctype html><html lang="fi"><head><meta charset="utf-8">${ICON_LINKS}<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="color-scheme" content="light dark"><title>Oma lista · Lukupino</title>
${FONTIT}
<style>${css}
.ol1{max-width:720px;margin:0 auto;padding:0 16px 120px}
.ol1 .ey{font-size:11px;letter-spacing:.12em;text-transform:uppercase;font-weight:700;color:var(--mut);margin:22px 0 6px}
.ol1 h1{font-family:var(--f-display);font-weight:400;font-size:32px;line-height:1.12;margin:0 0 6px;text-wrap:balance;overflow-wrap:anywhere}
#ala{font-size:13px;color:var(--mut);margin:0 0 16px;font-variant-numeric:tabular-nums}
.ol{list-style:none;margin:0;padding:0}
.ol li{border-top:1px solid var(--line)}
.ol li:last-child{border-bottom:1px solid var(--line)}
.ol a{display:grid;grid-template-columns:24px 56px minmax(0,1fr);gap:12px;align-items:center;min-height:64px;padding:10px 0;color:var(--fg);text-decoration:none}
.ol .nro{font-size:14px;color:var(--mut);text-align:right;font-variant-numeric:tabular-nums}
.ol .kansi{width:56px;height:56px;border-radius:8px;background:var(--soft);overflow:hidden}
.ol .kansi img{display:block;width:100%;height:100%;object-fit:cover}
.ol .tx{min-width:0;display:flex;flex-direction:column;gap:2px}
.ol .tt{font-weight:600;font-size:15.5px;line-height:1.3;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.ol .ty{font-size:13px;color:var(--mut)}
@media(hover:hover){.ol a:hover .tt{color:var(--acc)}}
.tyhja{color:var(--mut);padding:24px 0;line-height:1.5}
</style></head>
<body>
${paluupalkki("Kirjasto", "/kirjasto")}
<main class="ol1"><div class="ey">Oma lista</div><h1 id="h1">Ladataan…</h1><p id="ala"></p><ol class="ol" id="ol"></ol><p class="tyhja" id="viesti" hidden></p></main>
<script>
${KPL_JS}
const id=decodeURIComponent(location.pathname.split('/').pop());
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const TYYPIT={artikkeli:'Artikkeli',video:'Video',podcast:'Podcast',kirja:'Kirja',some:'Some',dokumentti:'Dokumentti',kuva:'Kuva'};
function pv(s){const d=new Date(s);return d.getDate()+'.'+(d.getMonth()+1)+'.'}
// Artikkeli luetaan Lukupinossa, jos sen teksti on haettu; muu (podcast, video,
// maksumuurin takainen artikkeli) avautuu lähteessään. Ilman tekstiä lukunäkymä
// olisi tyhjä (katselmointi 20.12.2026). Vain http(s)-osoite kelpaa linkiksi ulos.
function ulos(r){const lue=(!r.media||r.media==='artikkeli')&&r.luettava;return !lue&&/^https?:/i.test(r.url)}
function rivi(r){const u=ulos(r);const h=u?r.url:'/lue/'+encodeURIComponent(r.id);
 return '<li><a href="'+esc(h)+'"'+(u?' target="_blank" rel="noopener"':'')+'><span class="nro">'+r.paikka+'</span>'
  +'<span class="kansi" aria-hidden="true">'+(r.image_url?'<img src="'+esc(r.image_url)+'" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">':'')+'</span>'
  +'<span class="tx"><span class="tt">'+esc(r.title||r.url)+'</span><span class="ty">'+esc(TYYPIT[r.media]||r.media||'Artikkeli')+(u?' ↗':'')+'</span></span></a></li>'}
async function load(){const r=await fetch('/ui/omalista/'+encodeURIComponent(id));
 if(r.status===401){location.href='/login';return}
 const ol=$('#ol');
 if(!r.ok){document.title='Listaa ei löytynyt · Lukupino';$('#h1').textContent='Listaa ei löytynyt.';
  $('#ala').innerHTML='Se on ehkä poistettu. <a href="/kirjasto">Takaisin Kirjastoon</a>';ol.classList.add('valmis');return}
 const d=await r.json();
 document.title=d.lista.nimi+' · Lukupino';
 $('#h1').textContent=d.lista.nimi;
 $('#ala').textContent=kpl(d.rivit.length,'tallennus','tallennusta')+' · päivitetty '+pv(d.lista.paivitetty_at);
 ol.innerHTML=d.rivit.map(rivi).join('');
 const v=$('#viesti');v.hidden=d.rivit.length>0;v.textContent=d.rivit.length?'':'Lista on tyhjä. Pyydä agenttia viemään tallennuksia listalle.';
 ol.classList.add('valmis')}
load();
</script>
</body></html>`;
}
