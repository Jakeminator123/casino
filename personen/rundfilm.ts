import path from 'node:path';
import {provrundan, type Rundprov} from '../studion/server/rundprov.ts';
import {fileOf} from '../filmen/runway-api.ts';

export function filmstycken(runda: Pick<Rundprov, 'delar' | 'fps' | 'sekunder'>) {
  const {fps} = runda, sista = Math.round(runda.sekunder * fps);
  const typer = new Set(['A1','A1V','A1S']);
  const steg = runda.delar.flatMap(d => d.steg);
  const startlage = steg[0]?.fore;
  if (!startlage?.sakert || !steg.at(-1)?.efter.sakert) throw Error('Rundfilmens start eller slut saknar verifierat kortläge.');
  const vilor = [{ruta:0, ankare:'A1', kortlage:startlage}, ...steg.flatMap(s => {
    if (!s.till || !s.efter.sakert) return [];
    // Mellan de två givvarven kan filmen också delas vid skon. Både
    // föregående och följande film får samma ruta med dealerns första kort på filten.
    const redo = s.fran === 'A3DC1' && s.till === 'A2.3' && s.efter.iHanden === 0;
    return typer.has(s.till) || redo ? [{ruta:Math.round(s.slut * fps), ankare:s.till, kortlage:s.efter}] : [];
  })];
  if (vilor.at(-1)?.ruta !== sista || vilor.at(-1)?.ankare !== 'A1') throw Error('Rundan slutar inte i A1.');
  // Minsta antal anrop. Vid lika antal väljs flest vanliga A1, vars personbild redan finns från tidigare filmer.
  const sist = vilor.length - 1;
  const vag: {antal:number; extra:number; nasta:number}[] = Array(vilor.length);
  vag[sist] = {antal:0, extra:0, nasta:sist};
  for (let i = sist - 1; i >= 0; i--) {
    for (let j = i + 1; j <= sist && vilor[j].ruta - vilor[i].ruta + 1 <= 30 * fps; j++) {
      if (!vag[j]) continue;
      const antal = vag[j].antal + 1, extra = vag[j].extra + Number(vilor[j].ankare !== 'A1');
      if (!vag[i] || antal < vag[i].antal || (antal === vag[i].antal && extra <= vag[i].extra)) vag[i] = {antal, extra, nasta:j};
    }
  }
  if (!vag[0]) {
    const i = vilor.findIndex((v,i) => i > 0 && v.ruta - vilor[i-1].ruta + 1 > 30 * fps);
    const fore = vilor[i-1], nasta = vilor[i];
    throw Error(`Mellan ${fore.ankare} vid ${(fore.ruta / fps).toFixed(2)} s och ${nasta.ankare} vid ${(nasta.ruta / fps).toFixed(2)} s behövs ${((nasta.ruta - fore.ruta + 1) / fps).toFixed(2)} s film. Kling 4 tar högst 30 s mellan två filmankare. Välj färre kort eller platser.`);
  }
  const stycken = [];
  for (let i = 0; i < sist; i = vag[i].nasta) {
    const start = vilor[i], slut = vilor[vag[i].nasta], rutor = slut.ruta - start.ruta + 1;
    const sekunder = Math.max(3, Math.ceil(rutor / fps));
    stycken.push({fran:start.ruta, till:slut.ruta, franAnkare:start.ankare, tillAnkare:slut.ankare, fore:start.kortlage, efter:slut.kortlage, rutor, sekunder, stillaEfter:sekunder * fps - rutor});
  }
  return stycken;
}

if (import.meta.main) {
  try {
    const [docka, text, lage, ...bilder] = process.argv.slice(2);
    for (const ankare of bilder) fileOf(path.resolve(import.meta.dirname, '..'), ankare);
    const r = await provrundan(docka, text, lage);
    if (r.fel.length) throw Error(r.fel.join(' '));
    const filer = new URL(r.oppna, 'http://localhost').searchParams.get('sekvens');
    console.log(JSON.stringify({docka, kortval:text, lage, fps:r.fps, sekunder:r.sekunder,
      kort:r.kort, iLadan:r.iLadan, hoppMm:r.hoppMm, filer, delar:r.delar, insamlingsklipp:r.insamlingsklipp, stycken:filmstycken(r)}));
  } catch (error) {
    console.error((error as Error).message); process.exitCode = 1;
  }
}
