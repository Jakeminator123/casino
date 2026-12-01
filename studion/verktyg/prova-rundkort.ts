// node studion/verktyg/prova-rundkort.ts [docka]
// Spela varje kortantal 2–7 hos dealern, plats 1 och plats 5, plus hela bordet.
import {provrundan} from '../server/rundprov.ts';

const docka = process.argv[2] ?? 'viktor';
const varianter = [];
for (let d=2; d<=7; d++) for (let p1=2; p1<=7; p1++) for (let p5=2; p5<=7; p5++) {
  varianter.push(`${d}${p1}000${p5}00`);
}
varianter.push('77777777');
let rutor = 0, storst = 0;
const fel: string[] = [];
for (const kort of varianter) {
  const p = await provrundan(docka,kort,'vanlig');
  rutor += p.kontrollrutor;
  storst = Math.max(storst,p.hoppMm);
  if (p.fel.length || p.iLadan !== p.kort) fel.push(`${kort}: ${p.iLadan}/${p.kort} i lådan. ${p.fel.join(' ')}`);
}
console.log(JSON.stringify({docka,varianter:varianter.length,insamlingsrutor:rutor,storstaSkarvMm:storst,fel}));
if (fel.length) process.exitCode = 1;
