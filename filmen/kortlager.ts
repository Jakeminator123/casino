// Kortlagret för en persons klipp: för klippen där ett kort läggs eller vänds med framsidan upp görs dealerns utskurna film
// om med ett hål där filmens eget kort låg, och kortets läge skrivs ruta för ruta (kortspåret), så att spelet ritar kortet
// självt under filmen, med den valör kortet har i spelet (Jakob 2026-12-03: valören ska inte ligga i filmen). Filmen görs en
// gång per klipp och passar varje valör; inget tolkas i webbläsaren.
//
//   node filmen/kortlager.ts <person> <kamera> (--plats 4 | --alla | --id <klipp-id> …) [--samtidigt 2] [--om] [--torr]
//
// --plats n: korten till plats n, dealerns egna kort och vändningen (det ett spel med en spelare på plats n behöver).
// --om: görs om fast filerna finns. --torr: säger bara vilka klipp som skulle göras.
// Filerna läggs bredvid klippets utskurna film (filmen/klipp/<person>/<kamera>/, utanför Git, görs om härifrån):
//   <klipp>.kortlager-<version>.webm            dealern utskuren, utan filmens kort där vårt ritas (efterarbete/lagg-pa-bord.ts)
//   <klipp>.kortlager-<version>.kortspar.json   kortets hörn i bilden per ruta, och läget där klippet slutar
// Studions flik Spelet läser dem genom studion/server/spel-routes.ts. Dolda kort (dealerns andra) görs inte: där är filmens
// röda rygg kortet. Ett klipp utan rörelsefil (en film ur enbart ankarbilder) har inget kortspår att följa och görs inte.
import {spawn} from 'node:child_process';
import {existsSync, mkdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {egetAv, lasFilmregister, type KlippNu, type Original} from '../lagret/filmregister.ts';
import {klippraderna} from '../studion/server/klipp-routes.ts';

/** Versionen av kortlagrets filer: höjs när sättet ändras, så att äldre filer inte tas för dagens. */
export const KORTLAGER = 2;
/** Kortlagrets två filer för ett klipp, ur adressen till dess utskurna film. */
export const kortlagerFiler = (utskuren: string) => { const bas = utskuren.replace(/\.utskuren-[0-9]+\.webm$/, ''); return {film: `${bas}.kortlager-${KORTLAGER}.webm`, spar: `${bas}.kortlager-${KORTLAGER}.kortspar.json`, in: `${bas}.mp4`}; };
/** Kortet ett klipp lägger med framsidan upp eller vänder (P4.C1, D.C3; "vänd" för vändningen), eller null: klippet hör inte till kortlagret. */
export function kortetI(k: Pick<KlippNu, 'skrivs' | 'korten' | 'fore' | 'efter'> & {rorelse?: string}): string | null {
  if (k.skrivs.startsWith('DEALERNS TUR ')) return 'vänd';
  if (!k.skrivs.startsWith('GIV ')) return null;
  const m = /A3(P[1-7]|D)C([1-7])/.exec(k.skrivs);
  if (m) return `${m[1]}.C${m[2]}`;
  const lagger = egetAv(k).lagger;
  // (dealerns kort 2–7 skrivs GIV A2.3>A2.3; det andra är det dolda och hör inte hit)
  return lagger.length === 1 && lagger[0] !== 'D.C2' ? lagger[0] : null;
}

if (import.meta.main) {
  const arg = process.argv.slice(2), ord = arg.filter((a, i) => !a.startsWith('--') && !['--plats', '--id', '--samtidigt'].includes(arg[i - 1]));
  const alla = (n: string) => arg.flatMap((a, i) => a === n && arg[i + 1] ? [arg[i + 1]] : []);
  const [person, kamera] = ord, plats = alla('--plats')[0], ider = new Set(alla('--id')), samtidigt = Math.max(1, Number(alla('--samtidigt')[0] ?? 2));
  if (!person || !kamera || !(plats || ider.size || arg.includes('--alla'))) throw Error('node filmen/kortlager.ts <person> <kamera> (--plats 4 | --alla | --id <klipp-id> …) [--samtidigt 2] [--om] [--torr]');
  const rot = process.cwd(), reg = await lasFilmregister(person, kamera, rot), rader = await klippraderna(rot, person, kamera);
  if ('varfor' in rader) throw Error(rader.varfor);
  const original = new Map(reg.rader.filter((r): r is Original => r.slag === 'original').map(o => [o.id, o])), utskuren = new Map(rader.rader.map(r => [r.id, r.utskuren?.src ?? null]));
  const mapp = path.join(rot, 'slask/filmen/kortlager'); mkdirSync(mapp, {recursive: true});
  type Jobb = {id: string; kort: string; argv: string[]; filer: string[]};
  const jobb: Jobb[] = [], hoppade: string[] = [];
  for (const k of reg.rader) {
    if (k.slag !== 'klipp') continue;
    const kort = kortetI(k);
    if (!kort || k.val === 'bort') continue;
    if (ider.size ? !ider.has(k.id) : plats ? !(kort === 'vänd' || kort.startsWith('D.') || kort.startsWith(`P${plats}.`)) : false) continue;
    const src = utskuren.get(k.id), o = original.get(k.original);
    if (!src || !o || !k.rorelse || !k.dockrutor) { hoppade.push(`${k.id}: ${!src ? 'inte utskuret' : !k.rorelse ? 'ingen rörelsefil' : 'inget original'}`); continue; }
    const f = kortlagerFiler(src.slice(1)), rorelse = `dockan/rorelser/${k.rorelse}.json`;
    if (!existsSync(path.join(rot, f.in)) || !existsSync(path.join(rot, rorelse))) { hoppade.push(`${k.id}: ${existsSync(path.join(rot, f.in)) ? 'rörelsefilen saknas' : 'klippets film saknas'}`); continue; }
    if (!arg.includes('--om') && existsSync(path.join(rot, f.film)) && existsSync(path.join(rot, f.spar))) continue;
    // (filmens ruta mot dockans: klippet börjar i rörelsens första ruta och slutar så många dockrutor senare som registret säger)
    const takt = path.join(mapp, `${k.id.replace(/\//g, '--')}.takt.json`);
    writeFileSync(takt, JSON.stringify({ankare: [{dockruta: 0, filmruta: 0}, {dockruta: k.dockrutor[1] - k.dockrutor[0], filmruta: k.rutor[1] - k.rutor[0]}]}));
    jobb.push({id: k.id, kort, filer: [f.film, f.spar], argv: ['filmen/efterarbete/lagg-pa-bord.ts', f.in, '--utskuren', '--original', o.fil, '--docka', rorelse, '--takt', takt, '--kortspar', f.spar, '--ut', f.film]});
  }
  console.log(`${jobb.length} klipp att göra${hoppade.length ? `, ${hoppade.length} går inte: ${hoppade.join('; ')}` : ''}`);
  if (arg.includes('--torr')) { for (const j of jobb) console.log(`  ${j.kort.padEnd(6)} ${j.id}`); process.exit(0); }
  let nasta = 0, fel = 0;
  const kor = async () => { for (;;) { const j = jobb[nasta++]; if (!j) return;
    const start = Date.now(), p = spawn(process.execPath, j.argv, {cwd: rot, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true}); let ut = '';
    p.stdout.on('data', d => { ut += d; }); p.stderr.on('data', d => { ut += d; });
    const kod = await new Promise<number>(klar => p.on('close', c => klar(c ?? 1)));
    if (kod !== 0) { fel++; console.log(`✗ ${j.kort.padEnd(6)} ${j.id}: ${ut.trim().split('\n').filter(l => /Error|hål|gick inte/.test(l))[0] ?? `kod ${kod}`}`); }
    else console.log(`✓ ${j.kort.padEnd(6)} ${j.id} (${Math.round((Date.now() - start) / 1000)} s)`); } };
  await Promise.all(Array.from({length: samtidigt}, kor));
  process.exit(fel ? 1 : 0);
}
