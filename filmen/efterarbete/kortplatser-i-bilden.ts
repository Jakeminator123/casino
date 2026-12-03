// Var kortplatserna och det som aldrig ska röras ligger i livebordets bild: läses av utan-liggande-kort.py, som tar bort
// liggande kort ur en personfilm från kamera 4 och behöver veta var de ska ligga utan att gissa.
//
//   node filmen/efterarbete/kortplatser-i-bilden.ts [<docka>] [--bredd 1280]
//
// Skriver JSON: för var och en av de 56 kortplatserna kortets fyra hörn i bilden där dockan lägger det (dockans egna
// landningar, studion/server/kortlagen.ts; en plats som dockan saknar tas ur livebordets regel, LIVE.cards), och för
// skon, den klara biten framför den, lådan och skärkortet deras konturer i bilden, upp till sin höjd (skon och lådan står
// upp ur filten). Bilden är livebordets kamera (table-live.ts LIVE_CAMERA) skalad till --bredd, med samma bildform.
// Och bordet (bordet): relingens yttre kant i relingens höjd runt bågen och längs dealerns kant, med hyllan bakom hans kant
// vid hans höger, som en kontur i bilden; levande-bakgrund.py byter aldrig något där eller under den mot rummets film.
import {kortlagen} from '../../studion/server/kortlagen.ts';
import {LIVE, LIVE_CAMERA, liveCardOutline, liveObstacles, liveSee} from '../../standarden/table-live.ts';
import type {Vec3} from '../../standarden/space.ts';

const argv = process.argv.slice(2), i = argv.indexOf('--bredd'), bredd = i >= 0 ? Number(argv[i + 1]) : 1280;
const docka = argv.find((a, k) => !a.startsWith('--') && argv[k - 1] !== '--bredd') ?? 'viktor';
if (!(bredd > 0)) throw Error('node filmen/efterarbete/kortplatser-i-bilden.ts [<docka>] [--bredd 1280]');
const s = bredd / LIVE_CAMERA.film.width, hojd = Math.round(LIVE_CAMERA.film.height * s);
const bild = (p: Vec3) => { const q = liveSee(p); if (!q) throw Error('En punkt ligger bakom kameran.'); return [(q.x + 0.5) * s - 0.5, (q.y + 0.5) * s - 0.5].map(v => Math.round(v * 100) / 100); };
const upp = (kontur: Vec3[], h: number) => [...kontur, ...kontur.map(p => [p[0], h, p[2]] as Vec3)].map(bild);

const {lagen} = await kortlagen(docka), dockans = new Map(lagen.map(l => [l.id, l]));
const kort = Object.fromEntries(Object.entries(LIVE.cards).map(([id, c]) => {
  const l = dockans.get(id), at: Vec3 = l ? [l.x, 0, l.z] : c.at, vrid = l ? ((-l.vinkel * 180 / Math.PI) % 180 + 180) % 180 : c.turn;
  return [id, {horn: liveCardOutline(at, vrid).map(bild), kalla: l ? `dockan (${l.fil})` : 'livebordets regel'}];
}));
const hojder: Record<string, number> = {'skon': LIVE.shoe.backHeight, 'den klara biten': 0.004, 'lådan': LIVE.box.height, 'skärkortet': 0.002};
const hinder = Object.fromEntries(liveObstacles().map(o => [o.name, upp(o.outline, hojder[o.name] ?? 0)]));
// (bågen från dealerns vänstra ände runt till hans högra, hyllans yttre sida och baksida, och relingen längs hans kant)
const {felt, rail, shelf} = LIVE, ut = felt.radius + rail.width, h = rail.above, bak = felt.edgeZ - rail.width, hylla = felt.edgeZ - shelf.back;
const bordet = [...Array.from({length: 73}, (_, k): Vec3 => { const v = Math.PI * k / 72; return [felt.centre[0] + ut * Math.cos(v), h, felt.centre[2] + ut * Math.sin(v)]; }),
  [felt.centre[0] - ut, h, hylla], [shelf.left, h, hylla], [shelf.left, h, bak], [felt.centre[0] + ut, h, bak]].map(p => bild(p as Vec3));
process.stdout.write(JSON.stringify({docka, bredd, hojd, kort, hinder, bordet}) + '\n');
