// Konseptit-osion sivut (7.12.2026): /konseptit ja /konsepti/:id.
//
// /konseptit on kuvaruudukko: jokaisesta konseptista kansikuvana ensimmäinen
// infograafi (tai värikäs tekstikansi), nimi ja ydin yhdellä lauseella;
// alla "Lyhyesti" muista some-jutuista. /konsepti/:id näyttää alkuperäiset
// kuvat selattavana galleriana ja kortin (renderMarkdown, research.ts).
// Data: konseptit.ts. Kirjoittaja: skills/lukupino-konsepti.
//
// Huom: asiakaskoodi on template literalissa, joten siinä ei saa olla
// kenoviivoja eikä dollari-aaltosulkeita (rivinvaihto: String.fromCharCode).

import { KYSY_CSS, KYSY_ICON, KYSY_JS } from "./kysy";
import { ICON_LINKS } from "./icon";
import { KAAVIOT_JS } from "./tutkimus";

const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Literata:opsz,wght@7..72,400;7..72,600&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&family=DM+Serif+Display&display=swap" rel="stylesheet">`;

const HEAD_BAR = `<header><div class="bar">
 <a class="brand" href="/" style="color:var(--fg)">← Lukupino</a><span style="flex:1"></span>
 <a class="ico" href="/konseptit" title="Konseptit" aria-label="Konseptit"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4"></path><path d="M12 3a6 6 0 0 0-3.6 10.8c.8.6 1.1 1.4 1.1 2.2h5c0-.8.3-1.6 1.1-2.2A6 6 0 0 0 12 3z"></path></svg></a>
 <a class="ico" href="/poiminnat" title="Poiminnat" aria-label="Poiminnat"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9.5 6C6.5 6.6 4.5 9 4.5 12.3V18h5.5v-5.5H7.3c.1-2.2 1.2-3.6 3-4.2L9.5 6zm9 0c-3 .6-5 3-5 6.3V18H19v-5.5h-2.7c.1-2.2 1.2-3.6 3-4.2L18.5 6z"></path></svg></a>
</div></header>`;

/** Teeman väri ensimmäisen listan mukaan: tekstikansi ja pieni merkki. */
const TEEMAT_CSS = `
.t-ai{--tk:#e6edfd;--tt:#1d3f9e}.t-tj{--tk:#fbeed6;--tt:#7a4a00}.t-yr{--tk:#e0f1e6;--tt:#14553a}.t-aj{--tk:#eee5f8;--tt:#55307e}.t-ta{--tk:#e2f1f1;--tt:#0f5354}.t-mu{--tk:#efebe3;--tt:#4b463d}
@media(prefers-color-scheme:dark){.t-ai{--tk:#1b2541;--tt:#a9c1ff}.t-tj{--tk:#352812;--tt:#f2c26b}.t-yr{--tk:#14301f;--tt:#8fd6ad}.t-aj{--tk:#291f39;--tt:#cfb3f3}.t-ta{--tk:#123030;--tt:#8ed4d3}.t-mu{--tk:#25231f;--tt:#d2cbbd}}`;

const TEEMA_JS = `function teema(ls){const l=(ls&&ls[0])||'';if(!l)return 't-mu';const T={'AI & agentit':'t-ai','Tuotejohtaminen':'t-tj','Yrittäjyys & GTM':'t-yr','Ajattelu & tuottavuus':'t-aj','Talous':'t-ta'};if(T[l])return T[l];
 let h=0;for(const c of l)h=(h*31+c.charCodeAt(0))|0;return ['t-ai','t-tj','t-yr','t-aj','t-ta'][Math.abs(h)%5]}
function kuka(u){try{const x=new URL(u,location.href);if(/(^|[.])(x|twitter)[.]com$/.test(x.hostname)){const h=x.pathname.split('/')[1];return h?'@'+h:'X'}if(x.pathname.indexOf('/file/')===0)return 'oma tallennus';return x.hostname.replace('www.','')}catch(e){return ''}}
function pvm(s){try{return new Date(s).toLocaleDateString('fi-FI',{day:'numeric',month:'numeric'})}catch(e){return ''}}`;

export function konseptitPage(css: string): string {
	return `<!doctype html><html lang="fi"><head><meta charset="utf-8">${ICON_LINKS}<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="color-scheme" content="light dark"><title>Konseptit · Lukupino</title>
${FONTS}
<style>${css}
${TEEMAT_CSS}
body{font-family:'DM Sans',-apple-system,system-ui,sans-serif}
.ko{max-width:1100px;margin:0 auto;padding:0 14px 80px}
.ko .ey{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--mut);margin:22px 0 2px}
.ko h1{font-family:'DM Serif Display',Georgia,serif;font-weight:400;font-size:34px;line-height:1.1;margin:0 0 6px}
.ko .lead{font-size:15px;line-height:1.5;color:var(--mut);margin:0 0 14px;max-width:620px}
.chips{display:flex;gap:6px;overflow-x:auto;padding-bottom:4px;margin:0 -14px 16px;padding-left:14px;padding-right:14px;scrollbar-width:none}
.chips::-webkit-scrollbar{display:none}
.chips button{flex:0 0 auto;min-height:34px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--fg);font:500 13px 'DM Sans',sans-serif;padding:0 12px;white-space:nowrap}
.chips button.on{background:var(--fg);color:var(--bg);border-color:var(--fg)}
.chips button em{font-style:normal;opacity:.6;margin-left:4px}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 12px}
@media(min-width:700px){.grid{grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:26px 18px}.ko{padding:0 24px 80px}.chips{margin:0 -24px 18px;padding-left:24px;padding-right:24px}.ko h1{font-size:42px}}
.kc{display:flex;flex-direction:column;gap:6px;text-decoration:none;color:var(--fg);min-width:0}
.kv{position:relative;aspect-ratio:4/5;border-radius:14px;overflow:hidden;background:var(--soft);border:1px solid var(--line)}
.kv img{width:100%;height:100%;object-fit:cover;object-position:top;display:block}
.kv .n{position:absolute;right:8px;bottom:8px;background:rgba(0,0,0,.62);color:#fff;font-size:11px;font-weight:600;padding:3px 8px;border-radius:999px}
.kv.tx{display:flex;flex-direction:column;justify-content:space-between;padding:14px;background:var(--tk);color:var(--tt);border-color:transparent}
.kv.tx small{font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;font-weight:700;opacity:.75}
.kv.tx span{font-family:Literata,Georgia,serif;font-size:19px;line-height:1.22;font-weight:600;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:6;-webkit-box-orient:vertical;overflow:hidden}
.kt{font-weight:700;font-size:15px;line-height:1.25;text-wrap:balance;overflow-wrap:anywhere}
.ky{font-size:13px;line-height:1.42;color:var(--mut);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.km{font-size:11.5px;color:var(--mut);display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.km i{font-style:normal;width:8px;height:8px;border-radius:50%;background:var(--tt);display:inline-block}
.km b{color:var(--star);font-weight:600}
.lyh{margin-top:40px}
.lyh h2{font-family:'DM Serif Display',Georgia,serif;font-weight:400;font-size:24px;margin:0 0 4px}
.lyh p.lead{margin-bottom:8px}
.ly{display:grid;grid-template-columns:1fr auto;gap:12px;align-items:center;padding:13px 0;border-top:1px solid var(--line);text-decoration:none;color:var(--fg)}
.ly b{display:block;font-size:15px;line-height:1.3;font-weight:600}
.ly span{display:block;font-size:13.5px;line-height:1.45;color:var(--mut);margin-top:3px}
.ly em{display:block;font-style:normal;font-size:12px;color:var(--mut);margin-top:4px}
.ly img{width:58px;height:58px;border-radius:10px;object-fit:cover;object-position:top;background:var(--soft)}
@media(min-width:900px){.lyl{columns:2;column-gap:32px}.ly{break-inside:avoid}}
.empty{color:var(--mut);padding:40px 0;text-align:center;line-height:1.5}
</style></head>
<body>
${HEAD_BAR}
<main class="ko">
<div class="ey">Lukupino</div>
<h1>Konseptit</h1>
<p class="lead" id="lead">Kehikot ja ajatusmallit, jotka olet tallentanut X:stä ja muualta, avattuina kuvineen. Alempana lyhyesti muut some-jutut.</p>
<div class="chips" id="chips"></div>
<div class="grid" id="grid"><div class="empty">Ladataan…</div></div>
<section class="lyh" id="lyh" hidden><h2>Lyhyesti</h2><p class="lead">Muut X- ja some-tallennukset parilla lauseella.</p><div class="lyl" id="ly"></div></section>
</main>
<script>
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
${TEEMA_JS}
let K=[],valittu='';
function kortti(k){const kansi=k.kansi?'<img src="'+esc(k.kansi)+'" loading="lazy" alt="">'+(k.kuvia>1?'<span class="n">'+k.kuvia+' kuvaa</span>':''):'<small>Konsepti</small><span>'+esc(k.nimi)+'</span>';
 return '<a class="kc '+teema(k.lists)+'" href="/konsepti/'+encodeURIComponent(k.id)+'"><div class="kv'+(k.kansi?'':' tx')+'">'+kansi+'</div><div class="kt">'+esc(k.nimi)+'</div><div class="ky">'+esc(k.ydin)+'</div><div class="km"><i></i>'+esc(kuka(k.url))+' · '+pvm(k.saved_at)+(k.rating>0?' <b>'+'★'.repeat(k.rating)+'</b>':'')+'</div></a>'}
function rivi(k){return '<a class="ly" href="/konsepti/'+encodeURIComponent(k.id)+'"><div><b>'+esc(k.nimi)+'</b><span>'+esc(k.ydin)+'</span><em>'+esc(kuka(k.url))+' · '+pvm(k.saved_at)+'</em></div>'+(k.kansi?'<img src="'+esc(k.kansi)+'" loading="lazy" alt="">':'')+'</a>'}
function piirra(){const nak=K.filter(k=>!valittu||(k.lists||[]).indexOf(valittu)>=0);
 const ko=nak.filter(k=>k.tyyppi==='konsepti'),ly=nak.filter(k=>k.tyyppi==='lyhyt');
 $('#grid').innerHTML=ko.length?ko.map(kortti).join(''):'<div class="empty" style="grid-column:1/-1">'+(K.length?'Tällä listalla ei ole konsepteja.':'Ei vielä konsepteja. Aamun rutiini avaa X- ja some-tallennukset tänne, tai pyydä Claudelta: <i>tee konseptit</i>.')+'</div>';
 $('#lyh').hidden=!ly.length;$('#ly').innerHTML=ly.map(rivi).join('')}
function chips(){const n={};for(const k of K)for(const l of (k.lists||[]))n[l]=(n[l]||0)+1;
 const ls=Object.keys(n).sort((a,b)=>n[b]-n[a]);
 $('#chips').innerHTML=['<button type="button" data-l="" class="on">Kaikki<em>'+K.length+'</em></button>'].concat(ls.map(l=>'<button type="button" data-l="'+esc(l)+'">'+esc(l)+'<em>'+n[l]+'</em></button>')).join('')}
$('#chips').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;valittu=b.dataset.l;[...$('#chips').children].forEach(x=>x.classList.toggle('on',x===b));piirra()});
async function load(){const r=await fetch('/ui/konseptit?limit=500');if(r.status===401){location.href='/login';return}
 if(!r.ok){$('#grid').innerHTML='<div class="empty">Konsepteja ei saatu ladattua.</div>';return}
 K=(await r.json()).konseptit;const nk=K.filter(k=>k.tyyppi==='konsepti').length;
 if(K.length)$('#lead').textContent=nk+' konseptia ja '+(K.length-nk)+' lyhyttä juttua X:stä ja muualta, avattuina kuvineen.';
 chips();piirra()}
load();
</script></body></html>`;
}

export function konseptiPage(css: string): string {
	return `<!doctype html><html lang="fi"><head><meta charset="utf-8">${ICON_LINKS}<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="color-scheme" content="light dark"><title>Konsepti · Lukupino</title>
${FONTS}
<style>${css}
${TEEMAT_CSS}
:root{--hl:rgba(242,201,76,.32);--hll:#d29200}
@media(prefers-color-scheme:dark){:root{--hl:rgba(242,201,76,.2);--hll:#e3b341}}
body{font-family:'DM Sans',-apple-system,system-ui,sans-serif}
.k1{max-width:720px;margin:0 auto;padding:0 18px 160px}
.k1 .ey{display:flex;gap:8px;align-items:center;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--mut);margin:22px 0 6px}
.k1 .ey i{font-style:normal;padding:3px 8px;border-radius:999px;background:var(--tk);color:var(--tt);letter-spacing:.08em;font-weight:700}
.k1 h1{font-family:'DM Serif Display',Georgia,serif;font-weight:400;font-size:32px;line-height:1.12;margin:0 0 10px;text-wrap:balance;overflow-wrap:anywhere}
.k1 .yd{font-family:Literata,Georgia,serif;font-size:18.5px;line-height:1.55;margin:0 0 12px;text-wrap:pretty}
.k1 .meta{font-size:13px;color:var(--mut);display:flex;gap:6px 12px;flex-wrap:wrap;align-items:center}
.k1 .meta a{color:var(--acc)}
.rtr{display:flex;align-items:center;gap:6px;margin:12px 0 4px;flex-wrap:wrap}
.rtr button{min-height:36px;border-radius:999px;border:1px solid var(--line);background:var(--soft);color:var(--mut);font:600 13px 'DM Sans',sans-serif;padding:0 12px}
.rtr .st button{font-size:17px;padding:0 9px;line-height:1}
.rtr button.on{border-color:var(--star);color:var(--star)}
.rtr .lb{font-size:12px;color:var(--mut);margin-left:4px}
.gl{position:relative;margin:18px -18px 6px}
.gr{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;-webkit-overflow-scrolling:touch;gap:10px;padding:0 18px}
.gr::-webkit-scrollbar{display:none}
.gr a{flex:0 0 100%;scroll-snap-align:center;display:block;border-radius:14px;overflow:hidden;background:var(--soft);border:1px solid var(--line)}
.gr img{display:block;width:100%;height:auto;max-height:82vh;object-fit:contain;margin:0 auto}
.gc{display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--mut);padding:8px 18px 0}
.gc .dots{display:flex;gap:5px}.gc .dots i{width:6px;height:6px;border-radius:50%;background:var(--line)}.gc .dots i.on{background:var(--fg)}
@media(min-width:760px){.gl{margin:18px 0 6px}.gr{padding:0}.gr a{flex-basis:calc(50% - 5px)}.gc{padding:8px 0 0}}
.kuva{--k-fg:var(--fg);--k-mut:var(--mut);--k-line:var(--line);--k-bg:var(--card);--k-soft:var(--soft);--k-acc:var(--acc);--k-r:#b8420e;margin:22px 0;padding:14px;border:1px solid var(--k-line);border-radius:12px;background:var(--k-bg);color:var(--k-fg)}
@media(prefers-color-scheme:dark){.kuva{--k-r:#f08a52}}
.kuva svg,.kuva .sv img{display:block;max-width:100%;height:auto;margin:0 auto}
.kuva .sv{overflow-x:auto}.kuva .leve svg,.kuva .leve img{min-width:620px;max-width:none}
.kuva pre.mermaid{margin:0;background:none;border:0;padding:0;text-align:center;font-family:'DM Sans',sans-serif;white-space:pre;overflow-x:auto}
.kuva figcaption{font-size:13.5px;line-height:1.45;color:var(--k-mut);margin-top:10px}
#tx{overflow-wrap:break-word;margin-top:14px;font-size:16.5px;line-height:1.62;-webkit-user-select:text;user-select:text}
#tx h2{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--mut);margin:28px 0 8px;font-weight:700}
#tx h2:first-child{margin-top:10px}
#tx h3{font-size:16px;margin:18px 0 6px}
#tx p{margin:0 0 12px;text-wrap:pretty}
#tx ul,#tx ol{margin:0 0 12px;padding-left:0;list-style:none}
#tx ol{counter-reset:o}
#tx li{position:relative;margin:0 0 10px;padding:10px 12px 10px 14px;border-radius:12px;background:var(--soft)}
#tx ol li{counter-increment:o;padding-left:42px}
#tx ol li::before{content:counter(o);position:absolute;left:12px;top:10px;width:20px;height:20px;border-radius:50%;background:var(--fg);color:var(--bg);font-size:11.5px;font-weight:700;display:grid;place-items:center}
#tx li ul,#tx li ol{margin:8px 0 0}
#tx li li{background:var(--card)}
#tx blockquote{margin:0 0 12px;padding:6px 0 6px 14px;border-left:3px solid var(--star);font-family:Literata,Georgia,serif;font-style:italic}
#tx code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.85em;background:var(--soft);padding:1px 5px;border-radius:5px}
#tx a{color:var(--acc);text-underline-offset:2px;overflow-wrap:anywhere}
#tx strong{font-weight:700}
.lyhyt #tx{font-family:Literata,Georgia,serif;font-size:17.5px;line-height:1.66}
.lyhyt #tx li{background:none;padding:0 0 0 16px}.lyhyt #tx li::before{content:'·';position:absolute;left:2px}
.po{margin-top:30px}
.po h2{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--mut);margin:0 0 8px;font-weight:700}
.po blockquote{margin:0 0 10px;padding:12px 14px;border-radius:12px;background:var(--soft);font-family:Literata,Georgia,serif;font-size:16px;line-height:1.5}
.po blockquote small{display:block;font-family:'DM Sans',sans-serif;font-size:12px;color:var(--mut);margin-top:4px}
.kf{margin-top:30px;padding-top:16px;border-top:1px solid var(--line);display:flex;gap:10px;flex-wrap:wrap}
.kf a{display:inline-flex;align-items:center;min-height:40px;padding:0 14px;border-radius:999px;border:1px solid var(--line);color:var(--fg);text-decoration:none;font-size:14px;font-weight:500;background:var(--card)}
.hl{background:var(--hl);box-shadow:inset 0 -2px 0 var(--hll);border-radius:2px}
.box{margin:22px 0;padding:16px;border-radius:14px;background:var(--soft);font-size:15px;line-height:1.5}
.save{position:fixed;left:12px;right:12px;max-width:560px;margin:0 auto;bottom:calc(12px + env(safe-area-inset-bottom));z-index:5;display:flex;gap:8px;align-items:center;background:#16181d;color:#f3f3f3;border-radius:14px;padding:8px 8px 8px 14px;box-shadow:0 8px 30px rgba(0,0,0,.35);transform:translateY(calc(100% + 40px + env(safe-area-inset-bottom)));visibility:hidden;transition:transform .18s ease-out,visibility 0s linear .18s}
.save.show{transform:none;visibility:visible;transition:transform .18s ease-out}
.save .sx{flex:1;min-width:0;font-size:13px;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.save button{flex:0 0 auto;min-height:44px;border:0;border-radius:10px;padding:0 14px;font-size:14px;font-weight:700;background:#f2c94c;color:#1a1a1a;white-space:nowrap}
.toast{position:fixed;left:50%;top:70px;transform:translateX(-50%);background:var(--fg);color:var(--bg);font-size:13.5px;padding:8px 14px;border-radius:999px;opacity:0;transition:opacity .2s;z-index:6;pointer-events:none}
.toast.show{opacity:1}
.empty{color:var(--mut);padding:40px 0;text-align:center}
${KYSY_CSS}
</style></head>
<body>
${HEAD_BAR}
<main class="k1" id="k1"><div id="top"><div class="empty">Ladataan…</div></div><div id="gal"></div><div id="tx"></div><div id="po"></div><div class="kf" id="kf"></div></main>
<div class="save" id="save"><span class="sx" id="sx"></span><button type="button" id="sbtn">Tallenna poiminnaksi</button></div>
<div class="toast" id="toast"></div>
<script>
var KYSY_LAJI='konsepti';${KYSY_JS}
const id=decodeURIComponent(location.pathname.split('/').pop());
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
${TEEMA_JS}
let B=null,D=null,saved=[],pending=null;
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),1800)}
const LBL=['perehdy','kelpaa','hyvä','helmi'];
function paintRt(){const r=B.rating;$('#rtr').innerHTML='<button type="button" data-r="0" class="'+(r===0?'on':'')+'">Perehdy</button><span class="st">'+[1,2,3].map(n=>'<button type="button" data-r="'+n+'" class="'+(r!=null&&r>=n?'on':'')+'" aria-label="'+n+' / 3">★</button>').join('')+'</span><span class="lb">'+(r==null?'arvioi':LBL[r])+'</span>'}
function mark(){const qs=saved.map(q=>String(q).toLowerCase().trim()).filter(q=>q.length>=8);if(!qs.length)return;
 const w=document.createTreeWalker($('#tx'),NodeFilter.SHOW_TEXT);const nodes=[];while(w.nextNode())nodes.push(w.currentNode);
 for(const n of nodes){if(n.parentNode&&n.parentNode.closest&&n.parentNode.closest('figure'))continue;const L=n.nodeValue.toLowerCase();let best=null;for(const q of qs){const i=L.indexOf(q);if(i>=0&&(!best||i<best.i))best={i,len:q.length}}
  if(!best)continue;const mid=n.splitText(best.i);mid.splitText(best.len);const sp=document.createElement('span');sp.className='hl';mid.parentNode.replaceChild(sp,mid);sp.appendChild(mid)}}
function head(){const k=D.konsepti,lyh=k&&k.tyyppi==='lyhyt';const lista=(B.lists&&B.lists[0])||'';
 document.body.className=teema(B.lists)+(lyh?' lyhyt':'');
 $('#top').innerHTML='<div class="ey"><i>'+(lyh?'Lyhyesti':'Konsepti')+'</i>'+esc(lista)+'</div><h1>'+esc(k?k.nimi:(B.title||B.url))+'</h1>'+(k?'<p class="yd">'+esc(k.ydin)+'</p>':'')
  +'<div class="meta"><a href="'+esc(B.url)+'" target="_blank" rel="noopener">'+esc(kuka(B.url)||'lähde')+'</a><span>tallennettu '+pvm(B.saved_at)+'</span><button type="button" class="kysy" onclick="kysy(B)" title="Avaa Claude-keskustelu tästä lähteestä">${KYSY_ICON}Kysy Claudelta</button></div><div class="rtr" id="rtr"></div>';
 paintRt()}
function galleria(){const k=D.kuvat||[];if(!k.length){$('#gal').innerHTML='';return}
 $('#gal').innerHTML='<div class="gl"><div class="gr" id="gr">'+k.map((f,i)=>'<a href="/file/'+esc(f.key)+'" target="_blank" rel="noopener" title="Avaa koko koossa"><img src="/file/'+esc(f.key)+'" alt="Alkuperäinen kuva '+(i+1)+' / '+k.length+'"'+(i>1?' loading="lazy"':'')+'></a>').join('')+'</div>'
  +'<div class="gc"><span id="gn">'+(k.length>1?'1 / '+k.length+' · pyyhkäise':'Napauta kuvaa: koko koko')+'</span>'+(k.length>1?'<span class="dots">'+k.map((f,i)=>'<i'+(i?'':' class="on"')+'></i>').join('')+'</span>':'')+'</div></div>';
 const gr=$('#gr');if(k.length>1)gr.addEventListener('scroll',()=>{const w=gr.firstElementChild.getBoundingClientRect().width+10;const i=Math.min(k.length-1,Math.round(gr.scrollLeft/w));$('#gn').textContent=(i+1)+' / '+k.length;[...document.querySelectorAll('.gc .dots i')].forEach((d,j)=>d.classList.toggle('on',j===i))},{passive:true})}
function poiminnat(){const q=D.quotes||[];$('#po').innerHTML=q.length?'<section class="po"><h2>Poiminnat</h2>'+q.map(x=>'<blockquote>'+esc(x.text)+(x.at||x.who?'<small>'+esc([x.who,x.at].filter(Boolean).join(' · '))+'</small>':'')+'</blockquote>').join('')+'</section>':''}
function alalinkit(){$('#kf').innerHTML='<a href="'+esc(B.url)+'" target="_blank" rel="noopener">Alkuperäinen ↗</a>'+(B.research_status==='valmis'?'<a href="/tutkimus/'+encodeURIComponent(B.id)+'">Tutkimus</a>':'')+'<a href="/konseptit">Kaikki konseptit</a>'}
async function load(){const r=await fetch('/ui/konsepti/'+encodeURIComponent(id));
 if(r.status===401){location.href='/login';return}
 if(!r.ok){$('#top').innerHTML='<div class="empty">Tallennusta ei löytynyt.</div>';return}
 D=await r.json();B=D.bookmark;saved=(D.quotes||[]).map(q=>q.text);document.title=(D.konsepti?D.konsepti.nimi:(B.title||''))+' · Konseptit';
 head();galleria();
 if(D.html){$('#tx').innerHTML=D.html;mark();kaaviot()}else $('#tx').innerHTML='<div class="box">Tästä ei ole vielä konseptikorttia. Aamun rutiini tekee sen, tai pyydä Claudelta: <i>tee konseptit</i>.</div>';
 poiminnat();alalinkit()}
${KAAVIOT_JS}
$('#top').addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('#rtr button');if(!b)return;const n=Number(b.dataset.r);const old=B.rating;B.rating=old===n?null:n;paintRt();
 const r=await fetch('/ui/bookmark/'+encodeURIComponent(id)+'/rating',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({rating:B.rating})});
 if(!r.ok){B.rating=old;paintRt();toast('Arvio ei tallentunut');return}B.rating=(await r.json()).rating;paintRt()});
let hideT;
document.addEventListener('selectionchange',()=>{const s=getSelection();const t=s&&!s.isCollapsed?s.toString().replace(/ +/g,' ').trim():'';
 const el=s&&s.anchorNode?(s.anchorNode.nodeType===1?s.anchorNode:s.anchorNode.parentElement):null;const inTx=el&&el.closest?el.closest('#tx'):null;
 if(t.length>=8&&inTx){clearTimeout(hideT);pending=t.split(String.fromCharCode(10)).join(' ');$('#sx').textContent='“'+pending+'”';$('#save').classList.add('show')}
 else{clearTimeout(hideT);hideT=setTimeout(()=>{pending=null;$('#save').classList.remove('show')},350)}});
async function saveSel(){if(!pending)return;const text=pending.length>2000?pending.slice(0,1997)+'…':pending;pending=null;$('#save').classList.remove('show');
 const r=await fetch('/ui/quotes',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text,bookmarkId:id,kind:'korostus'})});
 if(!r.ok){toast('Tallennus epäonnistui');return}
 saved.push(text);D.quotes=(D.quotes||[]).concat([{text}]);try{getSelection().removeAllRanges()}catch(e){}mark();poiminnat();toast('Tallennettu poimintoihin')}
const sb=$('#sbtn');sb.addEventListener('mousedown',e=>e.preventDefault());sb.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
sb.addEventListener('touchend',e=>{e.preventDefault();saveSel()},{passive:false});sb.addEventListener('click',saveSel);
load();
</script></body></html>`;
}
