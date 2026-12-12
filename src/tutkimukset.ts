// Tutkimuskortti ja sivu /tutkimukset (11.12.2026).
//
// Valmiita tutkimuksia oli 83, ja ne näkyivät etusivulla kolmena
// otsikkorivinä; loput olivat Näytä kaikki -napin takana eikä listalle ollut
// omaa sivua. Kortti näyttää nyt sen, minkä perusteella valitaan, mitä lukea:
// aihe värinä, otsikko, ydin yhdellä lauseella, lukuaika ja kuvien määrä.
//
// Kansi piirretään selaimessa tutkimuksen tunnisteesta: sama tunniste antaa
// aina saman kuvion, joten kannesta tulee tutkimuksen tuntomerkki ilman, että
// Worker käsittelee yhtään kuvaa. Tutkimuksen omaa kaaviota ei käytetä
// kantena: 64 pikselin levyisenä se olisi lukukelvoton, ja lista joutuisi
// siivoamaan ja lähettämään jokaisen SVG:n.
//
// Tila näytetään vain, kun se tiedetään: Uusi (alle 7 päivää, ei luettu) ja
// Luettu (omistajan merkki). Lukematta-tilaa ei ole, koska lukemista ei ole
// aiemmin kirjattu. Data: listTutkimukset (research.ts), /ui/tutkimukset.
//
// Huom: asiakaskoodi on template literalissa, joten siinä ei saa olla
// kenoviivoja eikä dollari-aaltosulkeita.

import { AIHEET_CSS, AIHEET_JS } from "./aiheet";
import { FONTIT } from "./teema";
import { alanavi, ylapalkki } from "./kuori";
import { ICON_LINKS } from "./icon";

/**
 * Kortin tyylit: etusivun hylly ja /tutkimukset. Vaatii fontit DM Sans ja Literata.
 * Kortin luokka on `tko`, ei `tk`: etusivun Tutkittavana-nappi on `button.q.tk`,
 * ja yhteinen nimi teki napista 64 px:n ruudukon [havaittu katselmoinnissa 11.12.2026].
 */
export const TKORTTI_CSS = `${AIHEET_CSS}
.tko{display:grid;grid-template-columns:64px minmax(0,1fr);gap:14px;align-items:start;padding:14px 0;border-bottom:1px solid var(--line);text-decoration:none;color:var(--fg)}
.tkk{display:block;width:64px;aspect-ratio:4/5;border-radius:2px 8px 8px 2px;background:var(--ab);overflow:hidden;box-shadow:inset 4px 0 0 rgba(0,0,0,.18),0 1px 4px rgba(0,0,0,.16)}
.tkk svg{display:block;width:100%;height:100%}
.tkb{display:block;min-width:0}
.tka{display:flex;align-items:center;gap:6px;font:700 11px/1.3 var(--f-ui);letter-spacing:.12em;text-transform:uppercase;color:var(--at)}
.tka i{width:7px;height:7px;border-radius:50%;background:var(--ac);flex:0 0 auto}
.tkt{font:700 16px/1.25 var(--f-ui);margin-top:4px;text-wrap:balance;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.tky{font:400 14.5px/1.45 var(--f-read);margin-top:4px;text-wrap:pretty;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
.tky.alku{color:var(--mut)}
.tkm{display:flex;flex-wrap:wrap;gap:3px 8px;align-items:center;font:400 12px/1.4 var(--f-ui);color:var(--mut);margin-top:7px}
.tkm b{font-weight:700;font-size:11px;letter-spacing:.04em;padding:1px 7px;border-radius:999px;background:var(--ak);color:var(--at)}
.tkm b.lu{background:none;padding:0;color:var(--star-ink);letter-spacing:0;font-size:12px}
.tkm em{font-style:normal;color:var(--star-ink);letter-spacing:.05em}
a.tko:hover .tkt{text-decoration:underline;text-underline-offset:2px}`;

/**
 * lukuaika(sanoja) → 'n min', mitat(t) → 'n min · m kuvaa' (tyhjä, jos kumpaakaan
 * ei tiedetä). 150 sanaa minuutissa: suomen sanat ovat pitkiä ja teksti tiivistä,
 * joten englannin 230–250 antaisi liian lyhyitä aikoja.
 */
export const MITAT_JS = `function lukuaika(s){return s?Math.max(1,Math.round(s/150))+' min':''}
function mitat(t){return [lukuaika(t.sanoja),t.kuvia?(t.kuvia===1?'1 kuva':t.kuvia+' kuvaa'):''].filter(Boolean).join(' · ')}`;

/**
 * tkansi(id) → kannen SVG, tkortti(t) → kortin HTML. Vaatii sivulta funktion
 * esc. Kannessa on kaksi otsikkoviivaa ja yksi kolmesta kaaviosta (pylväät,
 * käyrä, vaakapalkit); muodot tulevat tunnisteen tiivisteestä.
 */
export const TKORTTI_JS = `${AIHEET_JS}
${MITAT_JS}
function tkansi(id){let h=2166136261;for(const c of String(id)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}
 const r=()=>{h^=h<<13;h^=h>>>17;h^=h<<5;return ((h>>>0)%1000)/1000};
 const f=(x,y,w,k,o)=>'<rect x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+w.toFixed(1)+'" height="'+k.toFixed(1)+'" rx="1.2" fill="#fff" fill-opacity="'+o+'"/>';
 const laji=Math.floor(r()*3);let s=f(11,12,22+r()*16,3,'.9')+f(11,19,12+r()*14,3,'.45');
 if(laji===0){const n=5+Math.floor(r()*3),w=42/n,hi=Math.floor(r()*n);
  for(let i=0;i<n;i++){const k=7+r()*25;s+=f(11+i*w,64-k,Math.max(3,w-2.4),k,i===hi?'.95':'.5')}
  s+=f(11,65.5,42,1.2,'.5')}
 else if(laji===1){const n=6;let p='',y=58-r()*10,loppu=[0,0];
  for(let i=0;i<n;i++){const x=11+i*(42/(n-1));y=Math.max(34,Math.min(62,y+(r()-.62)*13));p+=(i?' L':'M')+x.toFixed(1)+' '+y.toFixed(1);loppu=[x,y]}
  s+='<path d="'+p+' L53 66 L11 66 Z" fill="#fff" fill-opacity=".22"/><path d="'+p+'" fill="none" stroke="#fff" stroke-opacity=".95" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="'+loppu[0].toFixed(1)+'" cy="'+loppu[1].toFixed(1)+'" r="2.6" fill="#fff"/>'}
 else{const n=4,hi=Math.floor(r()*n);for(let i=0;i<n;i++)s+=f(11,35+i*8,12+r()*30,4.6,i===hi?'.95':'.5')}
 return '<svg viewBox="0 0 64 80" aria-hidden="true" focusable="false">'+s+'</svg>'}
function tkortti(t){const an=aiheNimi(t.lists),uusi=!t.luettu_at&&Date.now()-new Date(t.created_at).getTime()<7*864e5;
 const m=mitat(t);
 return '<a class="tko '+aihe(t.lists)+'" href="/tutkimus/'+encodeURIComponent(t.id)+'"><span class="tkk">'+tkansi(t.id)+'</span><span class="tkb">'
 +'<span class="tka"><i></i>'+esc(an||'Tutkimus')+'</span><span class="tkt">'+esc(t.title||t.url)+'</span>'
 +(t.ydin?'<span class="tky">'+esc(t.ydin)+'</span>':t.alku?'<span class="tky alku">'+esc(t.alku)+'</span>':'')
 +'<span class="tkm">'+(m?'<span>'+m+'</span>':'')+(uusi?'<b>Uusi</b>':'')+(t.luettu_at?'<b class="lu">✓ Luettu</b>':'')+(t.rating>0?'<em>'+'★'.repeat(t.rating)+'</em>':'')+'</span></span></a>'}`;


export function tutkimuksetPage(css: string): string {
	return `<!doctype html><html lang="fi"><head><meta charset="utf-8">${ICON_LINKS}<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="color-scheme" content="light dark"><title>Tutkimukset · Lukupino</title>
${FONTIT}
<style>${css}
${TKORTTI_CSS}
.bar{max-width:1180px}
.tl{max-width:1180px;margin:0 auto;padding:0 16px 80px}
.tl h1{font-family:var(--f-display);font-weight:400;font-size:34px;line-height:1.1;margin:20px 0 6px}
.bar{max-width:1180px}
.tl .lead{font-size:15px;line-height:1.5;color:var(--mut);margin:0 0 14px}
.chips{display:flex;gap:6px;overflow-x:auto;margin:0 -16px 6px;padding:0 16px 4px;scrollbar-width:none}
.chips::-webkit-scrollbar{display:none}
.chips button{flex:0 0 auto;display:inline-flex;align-items:center;gap:6px;min-height:36px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--fg);font:500 13px var(--f-ui);padding:0 12px;white-space:nowrap}
.chips button i{width:8px;height:8px;border-radius:50%;background:var(--ac)}
.chips button.on{background:var(--fg);color:var(--bg);border-color:var(--fg)}
.chips button em{font-style:normal;color:var(--mut)}
.chips button.on em{color:inherit;opacity:.8}
@media(hover:hover) and (pointer:fine){.chips{flex-wrap:wrap;overflow-x:visible}}
.kk{font:700 11px/1.3 var(--f-ui);letter-spacing:.12em;text-transform:uppercase;color:var(--mut);margin:26px 0 0;padding-bottom:8px;border-bottom:1px solid var(--line)}
.tkg{display:grid;grid-template-columns:minmax(0,1fr);column-gap:36px}
@media(min-width:760px){.tl{padding:0 24px 80px}.bar{padding-left:24px;padding-right:24px}.chips{margin:0 -24px 6px;padding:0 24px 4px}.tl h1{font-size:42px}.tkg{grid-template-columns:repeat(2,minmax(0,1fr))}.tko{grid-template-columns:72px minmax(0,1fr);gap:16px}.tkk{width:72px}}
@media(min-width:1180px){.tkg{grid-template-columns:repeat(3,minmax(0,1fr))}}
.empty{color:var(--mut);padding:40px 0;text-align:center;line-height:1.5}
</style></head>
<body class="navi">
${ylapalkki("opit")}
<main class="tl">
${alanavi("opit", "tutkimukset")}
<h1>Tutkimukset</h1>
<p class="lead" id="lead">&nbsp;</p>
<div class="chips" id="chips"></div>
<div id="lista"><div class="empty">Ladataan…</div></div>
</main>
<script>
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
${TKORTTI_JS}
let T=[],valittu=null;
function kuu(s){const k=new Date(s).toLocaleDateString('fi-FI',{month:'long',year:'numeric'});return k.charAt(0).toUpperCase()+k.slice(1)}
function piirra(){const nak=T.filter(t=>valittu===null||aiheNimi(t.lists)===valittu);
 if(!nak.length){$('#lista').innerHTML='<div class="empty">'+(T.length?'Tästä aiheesta ei ole tutkimuksia.':'Ei vielä tutkimuksia. Jaa linkki numerolla 4 tai paina kortin Tutki-nappia, niin aamun rutiini kirjoittaa tutkimuksen.')+'</div>';return}
 let out='',nyk='';for(const t of nak){const k=kuu(t.created_at);if(k!==nyk){out+=(nyk?'</div>':'')+'<h2 class="kk">'+esc(k)+'</h2><div class="tkg">';nyk=k}out+=tkortti(t)}
 $('#lista').innerHTML=out+'</div>'}
function sirut(){const n={};for(const t of T){const a=aiheNimi(t.lists);n[a]=(n[a]||0)+1}
 const ls=Object.keys(n).sort((a,b)=>n[b]-n[a]);
 $('#chips').innerHTML=ls.length<2?'':['<button type="button" data-a="*" class="on">Kaikki <em>'+T.length+'</em></button>'].concat(ls.map(l=>'<button type="button" class="'+aihe([l])+'" data-a="'+esc(l)+'"><i></i>'+esc(l||'Ei listaa')+' <em>'+n[l]+'</em></button>')).join('')}
$('#chips').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;valittu=b.dataset.a==='*'?null:b.dataset.a;[...$('#chips').children].forEach(x=>x.classList.toggle('on',x===b));piirra()});
async function load(){const r=await fetch('/ui/tutkimukset');if(r.status===401){location.href='/login';return}
 if(!r.ok){$('#lista').innerHTML='<div class="empty">Tutkimuksia ei saatu ladattua.</div>';return}
 const d=await r.json();T=d.tutkimukset;
 const pv=T.length?new Date(T[0].created_at).toLocaleDateString('fi-FI',{day:'numeric',month:'numeric'}):'';
 $('#lead').textContent=(T.length===1?'1 tutkimus':T.length+' tutkimusta')+(pv?' · uusin '+pv:'')+(d.jonossa?' · '+d.jonossa+' tutkittavana':'');
 sirut();piirra()}
load();
</script></body></html>`;
}
