// Dealerns ljus: ljuset på varje dealer, mätt i filmbibliotekets original, som scenen rättar rummet efter (nyckeln
// roomFromDealer i scen.ts, räkningen i film.ts roomFromDealer). Jakob 2026-12-02: ett snittljus för varje dealer som
// scenen anpassar bakgrunden efter; rummets ljus ska likna ljuset på personen i filmerna, inte tvärtom, eftersom filmerna
// finns (filmen/MALAT-RUM.md).
//
//   node scenen/dealerns-ljus.ts [<person> …] [--per-sekund 2]
//
// Originalen är raderna "original" i filmregistret (filmen/bibliotek/<person>/<kamera>.json, lagret/filmregister.ts): Runways
// filmer av personen mot nyckelgrönt, med bordets vita kort, så som de kom, inte de efterarbetade klippen. Ur varje film tas
// --per-sekund rutor i sekunden (förval 2), avkodade som BT.709 i begränsat omfång och gjorda små (640 × 360, medel över
// ytan); bildpunkternas sRGB görs linjära som scenen gör (film.ts). I varje ruta (mattRuta):
//   hud      bildpunkter med hudens färg (klass): röd före grön före blå, mättnad 0,18–0,72, ton under 40°, nivå minst
//            0,59 (håret och skägget är mörkare). Ansiktet är huden i raderna från den översta raden med hud (pannan) och 0,2
//            av bildens höjd ned, händerna huden från 0,28 av höjden under den raden; halsen däremellan räknas inte.
//   skjorta  grå, mörka bildpunkter (mättnad under 0,22, nivå under 0,5) under ansiktet, ned till 0,6 av höjden under den
//            översta raden: skjortan och ärmarna, inte ögon och skägg.
//   vitt     kortens vita yta på filten, 0,55 av höjden under den raden och nedåt: nästan grå (mättnad under 0,1) och ljus,
//            men inte klippt (de klippta säger ingen färg), och inne i kortet (alla fyra grannar vita). Ljusets färg, som ett
//            grått kort.
//   sidor    ljusets riktning: bildens vänster mot dess höger (dealerns höger mot hans vänster), i ansiktet (delat vid
//            ansiktets mitt) och i skjortans bröst och axlar (raderna strax under ansiktet, högst 0,12 av bredden från mitten).
// En films värden är medlet över dess rutor (de vita bildpunkterna räknas samman), och dealerns medlet över filmerna, där
// varje film väger lika. Raderna gäller en dealer som sitter vid bordet som platsernas kameror ser honom.
//
// Utfilen (UTFIL, scenen/dealerns-ljus.json): {om, dealrar: {<person>: {<kamera>: Matt}}}, linjärt RGB (0–1), en nivå är
// luminansen (Rec. 709). Den skrivs om helt vid varje körning och görs om när ett original läggs till. Scenen läser den
// (sida.ts); servern lämnar ut den under /scenen/dealerns-ljus.json när filen står i SCENE_FILES (studion/server/adresser.ts).
// Test: scenen/tester/dealerns-ljus.test.ts.
import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {readdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {BIBLIOTEK, lasFilmregister} from '../lagret/filmregister.ts';
import {PAGE_WORDS} from './nycklar.ts';

const REPO = path.resolve(import.meta.dirname, '..');
/** Utfilen, från repots rot. */
export const UTFIL = 'scenen/dealerns-ljus.json';
/** Rutornas storlek när de mäts. */
export const MATT_BREDD = 640, MATT_HOJD = 360;

const LINJAR = Array.from({length: 256}, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
/** Luminansen av linjärt RGB (Rec. 709). */
export const luminans = (v: readonly number[]) => 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];

export const HUD = 1, SKJORTA = 2, VITT = 3, KLIPPT = 4;
/**
 * En bildpunkts slag (sRGB-byten): HUD, SKJORTA, VITT (nästan grå och ljus men inte klippt), KLIPPT (vitt som har slagit i
 * taket och inte säger någon färg) eller 0. Det nyckelgröna, filten, håret och skägget (för mörka), de röda korten och den
 * klara skon är inget av dem.
 */
export function klass(r: number, g: number, b: number): number {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), s = mx > 0 ? (mx - mn) / mx : 0;
  // hud: tonen 0–40° (röd störst, grön före blå, (g − b) högst två tredjedelar av (r − b)), grön och blå i hudens andel av
  // röd, och nivån minst 0,59: håret och skägget ligger kring 0,45–0,56 (Viktor 2026-12-02), pannan kring 0,8
  if (r >= g && g >= b && mx >= 150 && s >= 0.18 && s <= 0.72 && g >= 0.45 * r && g <= 0.85 * r && b >= 0.2 * r && 3 * (g - b) <= 2 * (r - b)) return HUD;
  if (s < 0.1 && mx >= 248) return KLIPPT;
  if (s < 0.1 && mx > 153) return VITT;
  if (s < 0.22 && mx > 10 && mx < 128) return SKJORTA;
  return 0;
}

/** Summan av linjärt RGB över n bildpunkter. */
export type Summa = {n: number; rgb: [number, number, number]};
/** En rutas mätning: summorna per del, och sidornas luminans (bildens vänster, höger) där båda sidor har nog. */
export type Ruta = {ansikte: Summa; hander: Summa; skjorta: Summa; vitt: Summa; ansiktetsSidor: [number, number] | null; skjortansSidor: [number, number] | null};
const summa = (): Summa => ({n: 0, rgb: [0, 0, 0]});
/** Minsta antal bildpunkter för att en del räknas i en ruta (vid 640 × 360). */
export const MINST = {ansikte: 150, hander: 60, skjorta: 500, sida: 40};

/** En ruta, rgb24 rad för rad (bredd × höjd), mätt; null när den inte visar något ansikte. */
export function mattRuta(rgb: Uint8Array, bredd: number, hojd: number): Ruta | null {
  const slag = new Uint8Array(bredd * hojd), perRad = new Uint32Array(hojd);
  for (let i = 0, p = 0; i < slag.length; i++, p += 3) { const k = klass(rgb[p], rgb[p + 1], rgb[p + 2]); slag[i] = k; if (k === HUD) perRad[Math.floor(i / bredd)]++; }
  // den översta raden med hud: där pannan börjar
  const nog = Math.max(3, Math.round(0.015 * bredd)); let topp = -1;
  for (let y = 0; y < hojd; y++) if (perRad[y] >= nog) { topp = y; break; }
  if (topp < 0) return null;
  const ansiktetsSlut = topp + 0.2 * hojd, handerFran = topp + 0.28 * hojd, skjortansSlut = topp + 0.6 * hojd, vittFran = topp + 0.55 * hojd, brostetsSlut = ansiktetsSlut + 0.15 * hojd;
  // ansiktets mitt: medianen av ansiktets kolumner
  const perKolumn = new Uint32Array(bredd); let iAnsiktet = 0;
  for (let y = topp; y < Math.min(hojd, ansiktetsSlut); y++) for (let x = 0; x < bredd; x++) if (slag[y * bredd + x] === HUD) { perKolumn[x]++; iAnsiktet++; }
  if (iAnsiktet < MINST.ansikte) return null;
  let mitt = 0; for (let x = 0, n = 0; x < bredd; x++) { n += perKolumn[x]; if (2 * n >= iAnsiktet) { mitt = x + 0.5; break; } }
  const ut: Ruta = {ansikte: summa(), hander: summa(), skjorta: summa(), vitt: summa(), ansiktetsSidor: null, skjortansSidor: null};
  const sidor = {ansikte: [0, 0, 0, 0], skjorta: [0, 0, 0, 0]}; // vänster summa, antal, höger summa, antal
  const lagg = (s: Summa, p: number) => { s.n++; s.rgb[0] += LINJAR[rgb[p]]; s.rgb[1] += LINJAR[rgb[p + 1]]; s.rgb[2] += LINJAR[rgb[p + 2]]; };
  for (let y = topp; y < hojd; y++) for (let x = 0; x < bredd; x++) {
    const i = y * bredd + x, k = slag[i], p = 3 * i; if (!k) continue;
    const lum = () => 0.2126 * LINJAR[rgb[p]] + 0.7152 * LINJAR[rgb[p + 1]] + 0.0722 * LINJAR[rgb[p + 2]];
    const sida = (s: number[]) => { const o = x < mitt ? 0 : 2; s[o] += lum(); s[o + 1]++; };
    if (k === HUD && y < ansiktetsSlut) { lagg(ut.ansikte, p); sida(sidor.ansikte); }
    else if (k === HUD && y >= handerFran) lagg(ut.hander, p);
    else if (k === SKJORTA && y >= ansiktetsSlut && y < skjortansSlut) { lagg(ut.skjorta, p); if (y < brostetsSlut && Math.abs(x + 0.5 - mitt) < 0.12 * bredd) sida(sidor.skjorta); }
    // (inne i ett kort: kanten mot den turkosa ramen och filten blandar in deras färg)
    else if (k === VITT && y >= vittFran && x > 0 && x < bredd - 1 && y < hojd - 1 && [i - 1, i + 1, i - bredd, i + bredd].every(j => slag[j] === VITT || slag[j] === KLIPPT)) lagg(ut.vitt, p);
  }
  const kvot = (s: number[]): [number, number] | null => s[1] >= MINST.sida && s[3] >= MINST.sida ? [s[0] / s[1], s[2] / s[3]] : null;
  ut.ansiktetsSidor = kvot(sidor.ansikte); ut.skjortansSidor = kvot(sidor.skjorta);
  return ut;
}

/** En dels ljus: linjärt RGB-medel, dess nivå (luminans) och dess färg (RGB med luminansen 1). */
export type Del = {rgb: number[]; niva: number; farg: number[]};
/** En dealers ljus från en kamera, eller en films (utan perFilm). sidor: bildens vänster genom dess höger, i ansiktet, i skjortan och sammantaget (det geometriska medlet). varme: hudens röda genom dess blå. */
export type Matt = {filmer: number; rutor: number; hud: Del | null; varme: number | null; ansikte: Del | null; hander: Del | null; skjorta: Del | null;
  ljusetsFarg: number[] | null; sidor: {ansikte: number | null; skjorta: number | null; kvot: number | null}; perFilm?: FilmensMatt[]};
export type FilmensMatt = {id: string; rutor: number; hud: number | null; varme: number | null; skjorta: number | null; sidor: number | null};

const runda = (v: number, d = 4) => Math.round(v * 10 ** d) / 10 ** d;
const del = (rgb: number[] | null): Del | null => { if (!rgb) return null; const y = luminans(rgb); return y > 0 ? {rgb: rgb.map(v => runda(v)), niva: runda(y), farg: rgb.map(v => runda(v / y))} : null; };
/** Medlet av listor av tal, var och en lika; null när ingen finns. */
const medel = (lista: (number[] | null)[]): number[] | null => { const l = lista.filter((v): v is number[] => !!v); return l.length ? l[0].map((_, k) => l.reduce((s, v) => s + v[k], 0) / l.length) : null; };
const geoMedel = (lista: (number | null)[]): number | null => { const l = lista.filter((v): v is number => v !== null && v > 0); return l.length ? Math.exp(l.reduce((s, v) => s + Math.log(v), 0) / l.length) : null; };
const ljusetsFarg = (rgb: number[] | null) => { const y = rgb ? luminans(rgb) : 0; return rgb && y > 0 ? rgb.map(v => v / y) : null; };

/** Rutorna av en film sammanfattade: varje del som medlet över rutorna där den räcker, de vita bildpunkterna sammanräknade, sidorna som det geometriska medlet. */
export function filmensLjus(rutor: readonly Ruta[]): {rutor: number; ansikte: number[] | null; hander: number[] | null; skjorta: number[] | null; vitt: number[] | null; sidor: {ansikte: number | null; skjorta: number | null}} {
  const per = (s: Summa, minst: number) => s.n >= minst ? s.rgb.map(v => v / s.n) : null;
  const vitt = rutor.reduce((s, r) => ({n: s.n + r.vitt.n, rgb: s.rgb.map((v, k) => v + r.vitt.rgb[k]) as [number, number, number]}), summa());
  return {rutor: rutor.length, ansikte: medel(rutor.map(r => per(r.ansikte, MINST.ansikte))), hander: medel(rutor.map(r => per(r.hander, MINST.hander))), skjorta: medel(rutor.map(r => per(r.skjorta, MINST.skjorta))),
    vitt: vitt.n ? vitt.rgb.map(v => v / vitt.n) : null, sidor: {ansikte: geoMedel(rutor.map(r => r.ansiktetsSidor && r.ansiktetsSidor[1] > 0 ? r.ansiktetsSidor[0] / r.ansiktetsSidor[1] : null)), skjorta: geoMedel(rutor.map(r => r.skjortansSidor && r.skjortansSidor[1] > 0 ? r.skjortansSidor[0] / r.skjortansSidor[1] : null))}};
}
/** En dealers ljus från en kamera: medlet över filmerna, där varje film väger lika. Hud är medlet av ansiktet och händerna. */
export function dealernsLjus(filmer: readonly {id: string; ljus: ReturnType<typeof filmensLjus>}[]): Matt {
  const hudAv = (f: ReturnType<typeof filmensLjus>) => medel([f.ansikte, f.hander]);
  const varmeAv = (rgb: number[] | null) => rgb && rgb[2] > 0 ? runda(rgb[0] / rgb[2], 3) : null;
  const sidorAv = (s: {ansikte: number | null; skjorta: number | null}) => geoMedel([s.ansikte, s.skjorta]);
  const ansikte = medel(filmer.map(f => f.ljus.ansikte)), hander = medel(filmer.map(f => f.ljus.hander)), hud = medel([ansikte, hander]);
  const sidor = {ansikte: geoMedel(filmer.map(f => f.ljus.sidor.ansikte)), skjorta: geoMedel(filmer.map(f => f.ljus.sidor.skjorta))};
  const farg = medel(filmer.map(f => ljusetsFarg(f.ljus.vitt))), kvot = sidorAv(sidor);
  return {filmer: filmer.length, rutor: filmer.reduce((s, f) => s + f.ljus.rutor, 0), hud: del(hud), varme: varmeAv(hud), ansikte: del(ansikte), hander: del(hander), skjorta: del(medel(filmer.map(f => f.ljus.skjorta))),
    ljusetsFarg: farg ? farg.map(v => runda(v)) : null, sidor: {ansikte: sidor.ansikte && runda(sidor.ansikte), skjorta: sidor.skjorta && runda(sidor.skjorta), kvot: kvot && runda(kvot)},
    perFilm: filmer.map(f => { const h = hudAv(f.ljus), s = sidorAv(f.ljus.sidor), sk = f.ljus.skjorta; return {id: f.id, rutor: f.ljus.rutor, hud: h && runda(luminans(h)), varme: varmeAv(h), skjorta: sk && runda(luminans(sk)), sidor: s && runda(s)}; })};
}

/** En films rutor, --per-sekund i sekunden, som rgb24 i mätstorleken, avkodade som BT.709 i begränsat omfång. */
async function lasRutor(fil: string, perSekund: number, varje: (ruta: Uint8Array) => void): Promise<void> {
  const storlek = MATT_BREDD * MATT_HOJD * 3;
  const ff = spawn('ffmpeg', ['-v', 'error', '-nostdin', '-i', fil, '-vf', `fps=${perSekund},scale=${MATT_BREDD}:${MATT_HOJD}:flags=area:in_color_matrix=bt709:in_range=tv:out_range=pc,format=rgb24`, '-f', 'rawvideo', '-'], {stdio: ['ignore', 'pipe', 'pipe']});
  let fel = '', buf: Buffer = Buffer.alloc(0);
  ff.stderr.on('data', d => { fel += d; });
  ff.stdout.on('data', (d: Buffer) => { buf = buf.length ? Buffer.concat([buf, d]) : d; while (buf.length >= storlek) { varje(new Uint8Array(buf.subarray(0, storlek))); buf = buf.subarray(storlek); } });
  await new Promise<void>((klar, nej) => { ff.on('error', nej); ff.on('close', kod => kod === 0 ? klar() : nej(Error(`ffmpeg föll på ${fil} (${kod}): ${fel.trim().slice(0, 300)}`))); });
}

/** Varje person i filmbiblioteket (eller de nämnda) och kamera med ett register: dess original mätta. */
async function mat(personer: string[], perSekund: number) {
  const bas = path.join(REPO, BIBLIOTEK), ut: Record<string, Record<string, Matt>> = {};
  const alla = (await readdir(bas, {withFileTypes: true})).filter(d => d.isDirectory() && PAGE_WORDS.dealer.shape.test(d.name)).map(d => d.name).sort();
  for (const person of personer.length ? personer : alla) {
    if (!alla.includes(person)) throw Error(`${person} finns inte i ${BIBLIOTEK}`);
    const kameror = (await readdir(path.join(bas, person), {withFileTypes: true})).filter(d => d.isFile() && d.name.endsWith('.json')).map(d => d.name.slice(0, -5)).filter(k => PAGE_WORDS.dealer.shape.test(k)).sort();
    for (const kamera of kameror) {
      const register = await lasFilmregister(person, kamera, REPO);
      const original = register.rader.filter(r => r.slag === 'original' && typeof r.fil === 'string' && r.fil.endsWith('.mp4') && existsSync(path.join(REPO, r.fil))) as {id: string; fil: string}[];
      if (!original.length) continue;
      const filmer: {id: string; ljus: ReturnType<typeof filmensLjus>}[] = [];
      for (const o of original) {
        const rutor: Ruta[] = [];
        await lasRutor(path.join(REPO, o.fil), perSekund, ruta => { const m = mattRuta(ruta, MATT_BREDD, MATT_HOJD); if (m) rutor.push(m); });
        filmer.push({id: o.id, ljus: filmensLjus(rutor)});
        console.log(`${person}/${kamera} ${o.id}: ${rutor.length} rutor`);
      }
      (ut[person] ??= {})[kamera] = dealernsLjus(filmer);
    }
  }
  return ut;
}

/** Utfilen som text: två blanksteg in, en lista av tal och en films rad på en rad. */
export function somText(dealrar: Record<string, Record<string, Matt>>): string {
  const om = 'Ljuset på varje dealer i filmbibliotekets original, mätt med scenen/dealerns-ljus.ts (filens huvud säger hur). Linjärt RGB 0–1; en nivå är luminansen; ljusetsFarg är de vita kortens färg med luminansen 1; sidor är bildens vänster genom dess höger. Skrivs om av verktyget, aldrig för hand.';
  return JSON.stringify({om, dealrar}, null, 2).replace(/\[\s+([-\d.,\s]+?)\s+\]/g, (_, tal: string) => `[${tal.split(/,\s*/).join(', ')}]`)
    .replace(/\{\s+("id"[^{}]*?)\s+\}/g, (_, rad: string) => `{${rad.replace(/\s*\n\s*/g, ' ')}}`) + '\n';
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), at = args.indexOf('--per-sekund'), perSekund = at >= 0 ? Number(args.splice(at, 2)[1]) : 2;
  if (!(perSekund > 0 && perSekund <= 24)) { console.error('--per-sekund ska vara ett tal mellan 0 och 24'); process.exit(2); }
  const dealrar = await mat(args, perSekund);
  await writeFile(path.join(REPO, UTFIL), somText(dealrar));
  for (const [person, kameror] of Object.entries(dealrar)) for (const [kamera, m] of Object.entries(kameror))
    console.log(`${person}/${kamera}: ${m.filmer} filmer, ${m.rutor} rutor; hud ${m.hud?.niva} (värme ${m.varme}), skjorta ${m.skjorta?.niva}, ljusets färg ${m.ljusetsFarg?.join(' ')}, sidor ${m.sidor.kvot}`);
  console.log(`skrev ${UTFIL}`);
}
