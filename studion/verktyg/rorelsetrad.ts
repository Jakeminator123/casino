// Kör från repots rot: node studion/verktyg/rorelsetrad.ts ../casino-rorelsetrad.html
// För en persondocka: node studion/verktyg/rorelsetrad.ts ../casino-rorelsetrad-viktor.html --docka viktor
import {execFileSync} from 'node:child_process';
import {readFile, readdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {schema} from '../server/schema-routes.ts';
import {BREDVID, inspelningsmarken, lasTagning} from '../../dockan/editor/tagning.ts';
import {provfilmer} from '../../dockan/editor/server/provtagningar.ts';
import {ankaret, type Motion} from '../../dockan/editor/rorelse.ts';
import {insamlingForUppstallning} from '../../dockan/editor/kortinsamling.ts';
import {somKamera} from '../../standarden/kameror.ts';
import type {Post} from '../sidor/lib/schemat.ts';

const {values, positionals} = parseArgs({options: {docka: {type: 'string', default: 'grund'}}, allowPositionals: true});
const [ut] = positionals;
if (positionals.length !== 1 || !ut || path.extname(ut).toLowerCase() !== '.html') throw Error('Ange HTML-filen som ska skrivas, exempelvis ../casino-rorelsetrad.html');
const rot = process.cwd();
const s = await schema(rot);
const vald = s.dockor.find(d => d.id === values.docka);
if (!vald) throw Error(`Okänd docka. Välj ${s.dockor.map(d => d.id).join(', ')}.`);
const docka = vald.id;
const rubrik = docka === 'grund' ? 'Grunddockans rörelseträd' : `Rörelseträdet för ${vald.namn}`;
const lyft = s.poster.filter(p => p.docka === docka && p.slag === 'lyft' && p.fil);
const register = new Map(lyft.map(p => [path.basename(p.fil!, '.json'), p.fil!]));
const studio = 'http://127.0.0.1:4319/studio';
const karta = (params: Record<string, string>) => studio + '/karta/?' + new URLSearchParams({docka, ...params});
const esc = (t: string) => t.replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]!));
const lank = (url: string, text: string) => `<a href="${esc(url)}">${esc(text)}</a>`;

type Video = {film: string; sida: string; namn: string; url: string};
type Belagg = Video & {status: 'aktuell' | 'oviss'; skal: string};
const belagg = new Map<string, Belagg[]>();
type Lage = {marken: string[]; tid: number; fran: string; till: string; byte?: number; fps: number};
const lasa = new Map<string, Lage>();
const problem: string[] = [...s.fel, ...s.avvikelser.map(a => a.text)];

async function rorelse(id: string, kort?: string[]) {
  const key = JSON.stringify([id, kort]);
  const finns = lasa.get(key);
  if (finns) return finns;
  const fil: Motion = JSON.parse(await readFile(path.join(rot, register.get(id)!), 'utf8'));
  const m = kort ? insamlingForUppstallning(fil, kort) : fil;
  const fran = ankaret(m,'borjan').namn ?? 'Startankare saknas';
  const till = ankaret(m,'slut').namn ?? 'Slutankare saknas';
  const meet = m.made?.times?.meet;
  const byte = fran === 'A2.3' && till !== 'A2M' && m.marke?.hander === 'tva' && meet != null && Number.isInteger(meet) && meet > 0 && meet < m.frames.length ? meet : undefined;
  const ref = {marken:inspelningsmarken(m), tid:m.frames.length / m.fps, fran, till, byte, fps:m.fps};
  lasa.set(key, ref);
  return ref;
}

const granser = new Map<string, Lage>();
for (const id of register.keys()) granser.set(id, await rorelse(id));

// Bara lästa tagningar får belägga en rörelse. Samma MP4 kan förekomma både i ett prov och i inspelningarna.
const klippmapp = 'dockan/inspelningar';
const bas = path.join(rot, klippmapp);
const lista = await readdir(bas).catch((e: NodeJS.ErrnoException) => {
  if (e.code === 'ENOENT') return [];
  throw e;
});
const klipp = new Set(lista);
const filmer: Video[] = [];
for (const n of lista.filter(n => n.endsWith('.mp4'))) {
  const sida = n.slice(0, -4) + BREDVID;
  if (!klipp.has(sida)) continue;
  const film = path.join(bas, n);
  const url = path.relative(path.dirname(path.resolve(ut)), film).split(path.sep).map(encodeURIComponent).join('/');
  filmer.push({film, sida:path.join(bas, sida), namn:n, url});
}
for (const p of await provfilmer(rot, klippmapp)) {
  filmer.push({film:path.join(rot, 'domen/prov', p.prov.id, p.prov.fil), sida:p.sida, namn:p.titel || p.prov.fil,
    url:studio + '/granska/?' + new URLSearchParams({prov:p.prov.id, fil:p.prov.fil})});
}

for (const video of filmer) {
  let t;
  try { t = lasTagning(JSON.parse(await readFile(video.sida, 'utf8'))).tagning; }
  catch { problem.push('Oläslig tagning för ' + video.namn); continue; }
  if (!t) { problem.push('Ogiltig tagning för ' + video.namn); continue; }
  if (t.docka !== docka) continue;
  const ids = [...new Set(t.spelas.rorelser)].filter(id => register.has(id));
  if (!ids.length) continue;
  let tid = 0;
  try {
    const data = execFileSync('ffprobe', ['-v','error','-select_streams','v:0','-show_entries','stream=duration','-of','csv=p=0',video.film], {encoding:'utf8'});
    tid = Number(data.trim());
  } catch { problem.push('Videoströmmen kunde inte kontrolleras för ' + video.namn); }
  for (const id of ids) {
    let ref;
    try { ref = await rorelse(id, t.spelas.bordskort); }
    catch { problem.push('Kortuppställningen kunde inte spelas för ' + video.namn); continue; }
    let skal = '';
    if (!Number.isFinite(tid) || tid <= 0) skal = 'Videolängd ej belagd';
    else if (!t.marken?.[id]) skal = 'Inspelningen saknar rörelsemärke';
    else if (!ref.marken.includes(t.marken[id])) skal = 'Äldre version av rörelsen';
    else if (somKamera(t.kamera.namn) !== 'spel') skal = 'Arkiv · inspelad från annan kamera än 4';
    else if (t.spelas.rorelser.length !== 1) skal = 'Ingår i en sekvens, klippgränsen behöver verifieras';
    else if (t.andringar.length || t.fart?.some(v => v !== 1)) skal = 'Tagningen har justeringar eller ändrad fart';
    else if (Math.abs(tid - ref.tid) > 0.075) skal = 'Annan längd än hela rörelsefilen';
    const b = belagg.get(id) ?? [];
    b.push({...video, status:skal ? 'oviss' : 'aktuell', skal:skal || 'Samma rörelsemärke och längd som den hela rörelsefilen'});
    belagg.set(id, b);
  }
}

const giltig = (id: string) => belagg.get(id)?.some(b => b.status === 'aktuell') ?? false;
const filid = (p: Post) => path.basename(p.fil!, '.json');
const avRorelse = new Map(s.rorelser.map(r => [r.id, lyft.filter(p => p.rorelse === r.id)]));
const medFilm = [...avRorelse.values()].filter(ps => ps.some(p => giltig(filid(p)))).length;
const spelbara = [...avRorelse.values()].filter(ps => ps.length).length;
const varianter = [...register.keys()].filter(giltig).length;

function variant(p: Post) {
  const id = filid(p), inspelat = belagg.get(id) ?? [];
  const g = granser.get(id)!;
  // En länk med explicit fil öppnar just varianten även om förvalet ändras senare.
  const url = studio + '/dockan/?' + new URLSearchParams({docka, giv:id, kamera:'plats4'});
  const via = g.byte === undefined ? '' : ' → ' + lank(url + '&t=' + g.byte/g.fps, 'A2M · ruta '+g.byte);
  const filmer = inspelat.map(b => `<li>${lank(b.url, b.namn)} · ${esc(b.skal)}</li>`).join('');
  const prefix = `lyft-${docka}-`;
  return `<details class="variant"><summary>${esc(p.etikett || p.text)} <code>${esc(id.startsWith(prefix) ? id.slice(prefix.length) : id)}</code></summary>
    <p>Hela filen · ${esc(g.fran)}${via} → ${esc(g.till)}</p>${lank(url, 'Spela varianten i Dockan')}${filmer ? '<ul>'+filmer+'</ul>' : '<p>Verifierad inspelning saknas i det genomgångna underlaget.</p>'}</details>`;
}

const trad = s.stadier.map(st => {
  const noder = s.rorelser.filter(r => r.stadium === st.id).map(r => {
    const ps = avRorelse.get(r.id) ?? [];
    const antal = ps.filter(p => giltig(filid(p))).length;
    const status = !ps.length ? 'Rörelsefil saknas' : antal ? `Inspelat · ${antal}/${ps.length} varianter` : 'Hel inspelning ej verifierad';
    return `<details class="move" data-film="${antal}" data-rorelse="${esc(r.id)}">
      <summary><strong>${esc(r.namn)}</strong><span class="anchor">${[r.fran,r.over,r.till].filter(Boolean).map(x=>esc(x!)).join(' → ')}</span><span class="${antal?'ok':'gap'}">${status}</span></summary>
      <div class="inside">${lank(karta({vy:'schema', rorelse:r.id}), 'Öppna rörelsen i Karta')}
      ${ps.map(variant).join('')}</div></details>`;
  }).join('');
  return `<section class="stage"><h2>${esc(st.namn)}</h2>${noder}</section>`;
}).join('');

const vagar = [['vanlig','Spelarna stannar eller drar kort','23000400'],['alla-tjocka','Alla spelare spricker','23000400'],['dealer-blackjack','Dealern har blackjack','22000200']];
const grenar = vagar.map(([lage, ord, kort]) => lank(karta({vy:'runda', rundlage:lage, rundkort:kort}), ord)).join('');
const ankare = s.ankare.map(a => lank(karta({vy:'schema', ankare:a.id}), a.id+' · '+a.namn)).join('');
const tid = new Intl.DateTimeFormat('sv-SE', {dateStyle:'long', timeStyle:'short', timeZone:'Europe/Stockholm'}).format(new Date(s.gjord));
const html = `<!doctype html><html lang="sv"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(rubrik)}</title><style>
*{box-sizing:border-box}body{margin:0;color:#eaece6;background:#131916;font:16px/1.5 system-ui,sans-serif}
main{max-width:1390px;margin:auto;padding:clamp(16px,4vw,48px)}h1{font-size:clamp(30px,5vw,52px);line-height:1.05;margin:.3em 0}
h2{font-size:1.18rem;margin:0 0 .7rem}p{margin:.5em 0}a{color:#c2e8cc;text-underline-offset:3px}
.top,.links{display:flex;flex-wrap:wrap;gap:8px 18px}.top{align-items:center;justify-content:space-between;color:#b1beb3}
.links a{padding:.32rem .62rem;background:#25322b;border-radius:4px}.numbers{color:#daca9b;margin:1.15rem 0}
.forest{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(345px,100%),1fr));gap:18px;align-items:start}
.stage{padding:18px;background:#1c2520;border:1px solid #39483e;border-radius:9px}
.move{margin-left:5px;border-left:2px solid #45634e;padding:5px 0 5px 12px}.move summary{position:relative;cursor:pointer}
.move>summary::before{content:'';position:absolute;left:-13px;top:13px;width:9px;border-top:2px solid #45634e}
.move summary strong{font-weight:600}.anchor,.ok,.gap{display:block;font-size:.81rem;padding-left:1rem}
.anchor,small,code{color:#b0beb4}.ok{color:#9eddb1}.gap{color:#e4c792}.inside{margin:9px 0;padding-left:.8rem}
.variant{font-size:.87rem;margin:.5rem 0}.variant code{display:block;overflow-wrap:anywhere;font-size:.78rem}
ul{padding-left:1.1rem;overflow-wrap:anywhere}.controls{margin:1rem 0;display:flex;gap:.7rem;align-items:center;flex-wrap:wrap}
input{accent-color:#98d6a5}.bottom{margin-top:22px;border-top:1px solid #405045;padding-top:16px}.help{color:#c1cbc3;max-width:88ch}
summary:focus-visible,a:focus-visible,input:focus-visible{outline:2px solid #e8c97e;outline-offset:3px}</style>
<main><div class="top"><small>Kontrollerat ${esc(tid)}</small>${lank(karta({vy:'schema',saknas:'1'}),'Öppna hela Schemat i Karta')}</div>
<h1>${esc(rubrik)}</h1>
<p class="numbers"><b>${spelbara}/${s.rorelser.length}</b> spelbara rörelsefamiljer · <b>${medFilm}/${s.rorelser.length}</b> med minst en hel inspelning som matchar · <b>${varianter}/${register.size}</b> rörelsefiler med sådant filmunderlag</p>
<h2>Vägar genom rundan</h2><nav class="links">${grenar}</nav>
<p class="help">Välj en väg för att följa en runda i Karta. Trädet nedan samlar alla katalogens familjer efter stadium. Öppna en familj för dess varianter, uppspelning och filmunderlag.</p>
<div class="controls"><label><input id="luckor" type="checkbox"> Visa bara familjer utan verifierad hel inspelning</label></div>
<div class="forest">${trad}</div><section class="bottom"><h2>Ankare</h2><nav class="links">${ankare}</nav></section>
<section class="bottom help"><h2>Vad kontrollen täcker</h2>
<p>Filmunderlaget kommer från den valda dockans MP4-filer med läsbar tagning i inspelningarna och Granska. En hel inspelning kräver en videoström, samma rörelsemärke, en enda rörelse och motsvarande speltid. En film kan belägga flera familjer om samma hela rörelsefil ingår i dem. Bildkvalitet och grepp kräver en visuell bedömning.</p>
<p>Split saknar ankare för två händer på samma plats. Dubbling använder extrakortets rörelse. Rundprovet har digitala insatser. De fysiska markerrörelserna går att spela var för sig.</p></section>
${problem.length ? '<h2>Underlag som kräver kontroll</h2><ul>'+problem.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>' : ''}
</main><script>document.getElementById('luckor').onchange = e => { for (const s of document.querySelectorAll('.stage')) { const noder = [...s.querySelectorAll('.move')]; for (const n of noder) n.hidden = e.target.checked && Number(n.dataset.film)>0; s.hidden = noder.every(n => n.hidden); } };</script></html>`;
await writeFile(ut, html, 'utf8');
console.log(`${s.stadier.length} stadier, ${spelbara}/${s.rorelser.length} familjer spelbara, ${medFilm} med verifierad hel inspelning, ${varianter}/${register.size} rörelsefiler med hel inspelning. ${problem.length} läsfel eller avvikelser.\n${path.resolve(ut)}`);
