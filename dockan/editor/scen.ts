// Scenen i editorn: livebordet (dockan/bygge/modeller/bord/standardbord_live.glb), stolen och grunddockan eller
// en persons docka i livebordets linsvärld (standarden/table-live.ts), med ljus som liknar Blenders bilder, kortet som rörelsen
// delar och kamerorna. Dockan ställs med dockans egen kod (dockan/kropp/figure-model.ts).
import * as T from 'three';
import {loadFigure, type Figure} from '../kropp/figure-model.ts';
import {dollNamed} from '../kropp/doll.ts';
import {LIVE, LIVE_CAMERA, liveFrame} from '../../standarden/table-live.ts';
import {GRUNDLJUS, STANDARD, lasGrundljus, type Grundljus} from '../../standarden/standard.ts';
import {CARD} from '../../standarden/space.ts';
import {doltSkokort, kortytor, RYGGTRYCK, tryckISkon} from './kort-ytor.ts';
import {kortkantshojd, tumbojensDjup} from '../kropp/korttumboj.ts';
import {RUMMETS_Z, loadTable, roomLight, parkStool} from './rum.ts';
import {cross, type Frame, type V3} from './rorelse.ts';
import {dockorna} from './dockval.ts';
import {kameransPlats, platsensKamera, type Kamera} from '../../standarden/kameror.ts';

/** Dockorna vid livebordet (dockan/kropp/doll.ts LIVE_DOLLS): grunddockan och en persons docka ur sina bilder (dockval.ts dockorna). */
export type Livedocka = string;
export const LIVEDOCKOR: readonly Livedocka[] = dockorna();
export const arLivedocka = (namn: string | null | undefined): namn is Livedocka => (LIVEDOCKOR as readonly string[]).includes(namn ?? '');
/** Filmens bild (livebordets egen, 1728 x 972): inspelningen görs i den. */
export const FILMBILD = LIVE_CAMERA.film;

// Rummet (bordet med skon, stolen bakom honom, golvet och ljuset) står i rum.ts.
const MODELLER = {grund: '/dockan/bygge/modeller/docka/standarddocka_grund.glb',
  bord: '/dockan/bygge/modeller/bord/standardbord_live.glb', stol: '/dockan/bygge/modeller/stol/dealerstol.glb'};

// Kamerornas namn och platsernas kameror står i standarden/kameror.ts (rent, så att ett test räknar dem likadant).
export {kameransPlats, platskamera, somKamera, type Kamera, type Platskamera} from '../../standarden/kameror.ts';
/** Sidokameran: bildens bredd (meter, som Blenders 'sida') och hur många gånger längre bort än Blenders den står (kameraVy). */
const SIDA = {bredd: 2.5, langre: 8};
/**
 * De fasta kamerorna: läge, punkten de ser mot och lodrät bildvinkel i grader. 'spel' är livebordets kamera (LIVE_CAMERA,
 * mätt i filmen): ögat 0,6175 m över filten rakt över origo, 18,13 grader ned, rullad som filmen (liveFrame), med
 * bildvinkeln ur brännvidden i sin egen bild (1728 x 972). En plats kamera är en spelares vy från sin insatsruta
 * (standarden/kameror.ts platsensKamera). Från sidan och uppifrån räknade från RUMMETS_Z (rum.ts).
 */
export function kameraVy(k: Exclude<Kamera, 'fri'>): {pos: V3; mot: V3; fov: number; upp?: V3} {
  const film = LIVE_CAMERA.film, fov = 2 * Math.atan(film.height / 2 / LIVE_CAMERA.focalPx) * 180 / Math.PI, z = RUMMETS_Z, lf = liveFrame();
  const oga = (e: {position: V3; forward: V3}) => ({pos: e.position, mot: [e.position[0] + e.forward[0] * 2, e.position[1] + e.forward[1] * 2, e.position[2] + e.forward[2] * 2] as V3, fov});
  // Från hans högra sida: Blenders kamera 'sida' (ortografisk, bilden 2,5 m bred, från X -3,0 m, 0,05 m bakom
  // och 0,25 m över filten, mot X 0 och 0,15 m under filten). Den här kameran har perspektiv, så den står SIDA.langre gånger
  // längre bort längs samma siktlinje med en så smal vinkel att bilden blir lika stor.
  if (k === 'sida') { const mot: V3 = [0, -0.15, z - 0.05], fran: V3 = [-3.0, 0.25, z - 0.05], d = fran.map((n, i) => (n - mot[i]) * SIDA.langre), avst = Math.hypot(...d);
    return {pos: mot.map((n, i) => n + d[i]) as V3, mot, fov: 2 * Math.atan(SIDA.bredd / (film.width / film.height) / 2 / avst) * 180 / Math.PI}; }
  if (k === 'topp') return {pos: [0.06, 2.15, z + 0.32], mot: [0.06, 0, z + 0.1], fov: 42}; // uppifrån, han överst i bilden
  const plats = kameransPlats(k);
  if (!plats || plats === 4) return {...oga(lf), upp: lf.up};
  return oga(platsensKamera(plats));
}

/**
 * Utseendet. 'vanligt' är Blenders bord som det är. 'nyckel' är för film där dealern ska skiljas ut i efterhand och
 * läggas på vårt eget bord: bakgrunden i en ren grön färg och utan golv, bordet och markerbrickan gröna och utan tryck,
 * kasseringslådan synlig vid insamling, och korten i spårfärger (framsidan vit innanför en ram med ett märke i ett hörn; ryggen gul
 * med ram, ett märke i mitten och ett vid ena kortsidan), så att sidan och hörnen går att känna igen. Allt omkring
 * dealern är grönt (Jakob 2026-11-26: "Ska inte också typ bordet och allt omkring bli grönt … Så gör väl 'dealer'"),
 * som i filmerna, där efterarbetets urklippning bara mäter grönt; bakgrunden var först blå, men blått ligger
 * för nära en blå skjorta. Bordet blir ljusare än bakgrunden i bilden, eftersom det är belyst. Färgerna ligger långt
 * från hud och från skons svarta.
 */
export type Utseende = 'vanligt' | 'nyckel';
/** Det som går att dölja i bilden: bordet, stolen och kortplatsernas markeringar från panelen, och dockan, kortet och skon från ett verktyg. */
export type Synligt = 'bord' | 'stol' | 'platser' | 'docka' | 'kort' | 'sko' | 'slask';
export const NYCKEL = {bakgrund: 0x00b140, bord: 0x00b140, kortrygg: 0xffd400, ram: 0x00c8ff, marke: 0xff2fd0, rodRygg: 0xb8333b};

export type Scen = {
  renderer: T.WebGLRenderer; scene: T.Scene; camera: T.PerspectiveCamera; figure: Figure; card: T.Object3D;
  /** Laddas för sig (35 MB); löst när bordet ligger på plats. */
  bord: Promise<{platser: {id: string; mm: number}[]; maxMm: number; kortP4Mm: number; kantZ: number; skivaY: number}>;
  /** Hans hud (den riggade kroppen), för mätningar på honom. */
  hud: T.SkinnedMesh;
  /** Visar eller döljer bordet (med skon och brickan), stolen eller bordets tryckta kortplatser. */
  synlig(vad: Synligt, pa: boolean): void;
  /** Hur stolen ställdes: sänkt, flyttad, sitsens överkant i modellen och nu (över golvet), djupet från höften till ryggstödet och från knäleden till sitsens framkant, och hans höftled i vilan. */
  stol: {sank: number; flytt: V3; sitsUppe: number; sitsNu: number; ryggstod: number; knaveck: number; hoft: V3};
  /** Ställer dockan i en ruta. */
  pose(f: Frame, hip: number[]): void;
  bone(name: string): T.Vector3;
  render(): void;
  setKamera(k: Kamera): void;
  storlek(): void;
  /** Inspelningens läge på eller av: bilden ritas i filmens storlek (FILMBILD, 1728 x 972) i stället för fönstrets. */
  filmstorlek(pa: boolean): void;
  bildvinkel(grader: number): void;
  /** Ritar bilden som den står nu och lämnar den som PNG (för inspelningen, i filmens storlek). */
  bild(): Promise<Blob>;
  filmRam(): {left: number; top: number; width: number; height: number};
  /** Vilket kort som delas: bordets eget (Blenders) eller det enkla, och i så fall varför (bordet har inte kommit, saknar sitt exempelkort giv_P4.C1, eller det är ingen enkel mesh). */
  kortet(): string;
  /** Korten som redan har lagts och ligger kvar på bordet (en sekvens vid livebordet, rorelse.ts sekvens): samma kort som delas, ett per läge. */
  lagda(kort: readonly Frame['card'][]): void;
  /** Nästa kort i skons mynning (när rörelsens eget kort har lämnat den; läget ur standarden, rorelse.ts nastaKortet): samma kort som delas; null döljer det. */
  nasta(kort: Frame['card'] | null): void;
};

/** Vilken docka som visas: grunddockan eller en persons docka. Alla har samma skelett, och en rörelse är händernas, armarnas och blickens
 *  lägen i rummet: kroppen ställs efter dem. */
export type Docka = Livedocka;

/**
 * Ljuset dockan filmas i: grundljuset (standarden/standard.ts GRUNDLJUS) som förval, eller ett rums eget med ?ljus=<rum> i
 * adressen (rummets id i scenen/rum.json: ett 360°-rum, eller salong och hall för de byggda; titta.ts --adress ljus=<rum>).
 * Rummens ljus räknas ut ur rummen av scenen/rumsljus.ts och står bredvid dem i registret; ?ljus=standard är förvalet.
 */
export async function rummetsLjus(rum: string | null): Promise<Grundljus> {
  if (!rum || rum === 'standard') return GRUNDLJUS;
  if (!/^[a-z0-9-]{1,30}$/.test(rum)) throw Error(`?ljus=${rum} är inget rum.`);
  const svar = await fetch('/scenen/rum.json', {cache: 'no-store'});
  if (!svar.ok) throw Error(`Rummens ljus (scenen/rum.json) kunde inte läsas: ${svar.status} ${svar.statusText}.`);
  type Post = {id?: unknown; grundljus?: unknown} | null;
  const register = await svar.json() as {rooms?: unknown; builtRooms?: unknown}, lista = (v: unknown) => Array.isArray(v) ? v as Post[] : [];
  const post = [...lista(register.rooms), ...lista(register.builtRooms)].find(r => r?.id === rum);
  if (!post) throw Error(`Rummet ${rum} (?ljus=${rum}) finns inte i scenen/rum.json.`);
  const ljus = lasGrundljus(post.grundljus);
  if (!ljus) throw Error(`Rummet ${rum} har inget grundljus i scenen/rum.json som går att läsa (node scenen/rumsljus.ts räknar ut det).`);
  return ljus;
}

export async function byggScen(canvas: HTMLCanvasElement, hip: number[], vila: Frame, laddar: (text: string) => void, utseende: Utseende, docka: Docka, rorelsensDocka: string | null | undefined, utanSkokort = false, nyckelslask = false): Promise<Scen> {
  const nyckel = utseende === 'nyckel', film = FILMBILD;
  const renderer = new T.WebGLRenderer({canvas, antialias: true}); renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  // Ljuset, bakgrunden, golvet och bildens tonkurva är rummets (rum.ts); nyckelfärgerna får en ren bakgrund och inget golv.
  // Ljuset är grundljuset, eller ett rums med ?ljus=<rum> (rummetsLjus).
  const ljusord = new URLSearchParams(location.search).get('ljus'); if (ljusord) laddar(`ljuset i ${ljusord}`);
  const scene = new T.Scene(); roomLight(scene, renderer, nyckel ? {background: NYCKEL.bakgrund} : undefined, await rummetsLjus(ljusord));
  const camera = new T.PerspectiveCamera(30, 1.5, 0.05, 40);

  // Kortet som delas, ritat här nedan (kortets sidor), mallen för de lagda korten och böjningen.
  const card = new T.Group(); card.matrixAutoUpdate = false; scene.add(card);
  let kortmall: T.Object3D = card, bojKort: (o: T.Object3D, b?: number[], tumfas?: number) => void = () => {};

  // Dockan: grunddockan eller en persons docka.
  laddar(docka.charAt(0).toUpperCase() + docka.slice(1));
  // En modell på prov (?modell=<namn> och ?bord=<namn> i adressen: standarddocka_<namn>.glb och standardbord_<namn>.glb
  // ur dockan/bygge/modeller), för den som bygger om dockan eller bordet och vill se det innan det byts in.
  const prov = (nyckel: string) => { const n = new URLSearchParams(location.search).get(nyckel); return n && /^[a-z0-9_]+$/.test(n) ? n : null; };
  // ?vridben=0: underarmens vridning läggs på ForeArm som i en docka utan vridben (för att jämföra; figure-model.ts).
  // Dockans storlek: spelar den sina egna rörelser visas den i sin egen storlek, den som rörelserna, handens punkter och
  // fingertopparna är mätta på. En annan kropp (en modell på prov, som en persons figur) görs så stor att armen blir den lyfta
  // rörelsens dockas (grunddockans), som rörelsens handleder är ritade för.
  const egen = !prov('modell') && rorelsensDocka === docka ? dollNamed(docka) : null;
  const lyftDocka = !egen && arLivedocka(rorelsensDocka) ? dollNamed(rorelsensDocka) : null, arm = egen ?? lyftDocka;
  const figure = await loadFigure(prov('modell') ? `/dockan/bygge/modeller/docka/standarddocka_${prov('modell')}.glb` : (MODELLER as Record<string, string>)[docka] ?? `/dockan/bygge/modeller/docka/standarddocka_${docka}.glb`, {twistBones: prov('vridben') !== '0', ...(arm ? {arm: arm.upperArm + arm.forearm} : {})}); scene.add(figure.root);
  const bone = (name: string) => { const b = figure.root.getObjectByName(name); if (!b) throw Error(`Dockan saknar leden ${name}.`); return b.getWorldPosition(new T.Vector3()); };
  const v = (p: number[]) => new T.Vector3(p[0], p[1], p[2]);
  /** En ruta på dockan: bålen ur axlarna och höften, armarna ur lederna, händerna ur sina 21 punkter, huvudet mot blicken. */
  // Blicken: dockans kod riktar linjen mellan hans ögon mot rutans blickpunkt, i vågen (figure-model.ts): den riktiga
  // dealerns blick ur filmen.
  function pose(f: Frame, h: number[]) {
    const s3 = (p: number[], q: number[]): V3 => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
    const hand = (p: number[][], side: 1 | -1) => { const n = cross(s3(p[5], p[0]), s3(p[17], p[0])), mid = [(p[9][0] + p[12][0]) / 2, (p[9][1] + p[12][1]) / 2, (p[9][2] + p[12][2]) / 2];
      return {forward: s3(mid, p[0]), palm: [n[0] * side, n[1] * side, n[2] * side] as V3, points: p as V3[]}; };
    const looks = v(f.g).sub(v(f.h)).normalize();
    figure.pose({hip: h as V3, shoulders: [f.R.s as V3, f.L.s as V3], arms: [{shoulder: f.R.s as V3, elbow: f.R.e as V3, wrist: f.R.w as V3}, {shoulder: f.L.s as V3, elbow: f.L.e as V3, wrist: f.L.w as V3}],
      hands: [hand(f.R.p, 1), hand(f.L.p, -1)], looks: [looks.x, looks.y, looks.z], lookAt: f.g as V3, face: f.a ?? {}, // ansiktet i vila där rutan inte har något
      ...(f.hv ? {headAt: f.hv as V3} : {}), ...(f.ht ? {headTilt: f.ht} : {})}); // (en lyft rörelse kan ge huvudets eget mål, hv, och dess tippning, ht: då ser ögonen på blickpunkten och huvudet dit)
    kortLage(card, f.card); bojKort(card, f.card.b, f.card.tumfas);
    if (kortmall !== card) bordssaker(f.bord ?? []);
  }
  /** Kortet: lokalt x tvärs, y ut ur framsidan (normalen), z längs långsidan. */
  function kortLage(o: T.Object3D, k: Frame['card']) {
    const n = v(k.n).normalize(), l = v(k.l).normalize(), x = new T.Vector3().crossVectors(n, l);
    o.matrix.makeBasis(x, n, l).setPosition(v(k.c)); o.matrixWorldNeedsUpdate = true;
  }
  // Marker och kortbuntar som handen flyttar. Geometrier och material delas mellan de spelade rutorna.
  const saker = new T.Group(); scene.add(saker);
  const markerRadie = 0.0195, markerHojd = 0.0033;
  // De ljusa kantinläggen går runt varje marker. I helbild ska tre staplade marker gå att skilja åt.
  const halv = markerHojd / 2, fas = 0.0004;
  const profil = [
    new T.Vector2(0, -halv), new T.Vector2(markerRadie - 0.004, -halv),
    new T.Vector2(markerRadie - fas, -halv), new T.Vector2(markerRadie, -halv + fas),
    new T.Vector2(markerRadie, halv - fas), new T.Vector2(markerRadie - fas, halv),
    new T.Vector2(markerRadie - 0.004, halv), new T.Vector2(0, halv),
  ];
  const markerForm = new T.LatheGeometry(profil, 48).toNonIndexed();
  const horn = markerForm.getAttribute('position'), farger = new Float32Array(horn.count * 3);
  const rod = new T.Color(0xa73937), ljus = new T.Color(0xf1dfbc);
  for (let i = 0; i < horn.count; i += 3) {
    const x = (horn.getX(i) + horn.getX(i + 1) + horn.getX(i + 2)) / 3;
    const z = (horn.getZ(i) + horn.getZ(i + 1) + horn.getZ(i + 2)) / 3;
    const inlagg = Math.hypot(x, z) > markerRadie - 0.004 && Math.cos(6 * Math.atan2(z, x)) > 0.7;
    for (let k = i; k < i + 3; k++) (inlagg ? ljus : rod).toArray(farger, k * 3);
  }
  markerForm.setAttribute('color', new T.BufferAttribute(farger, 3));
  const marker = new T.Mesh(markerForm, new T.MeshStandardMaterial({vertexColors: true, roughness: 0.72}));
  function bordssaker(lista: NonNullable<Frame['bord']>) {
    while (saker.children.length > lista.length) saker.remove(saker.children[saker.children.length - 1]);
    lista.forEach((s, i) => {
      let bunt = saker.children[i];
      if (!bunt) { bunt = new T.Group(); saker.add(bunt); }
      if (bunt.userData.slag !== s.slag) { bunt.clear(); bunt.userData.slag = s.slag; }
      const antal = Math.max(0, Math.floor(s.antal));
      const tjocklek = s.slag === 'marker' ? markerHojd : CARD.thickness;
      while (bunt.children.length > antal) bunt.remove(bunt.children[bunt.children.length - 1]);
      while (bunt.children.length < antal) {
        const o = s.slag === 'marker' ? marker.clone() : kortmall.clone();
        o.position.y = (bunt.children.length + 0.5) * tjocklek; bunt.add(o);
      }
      bunt.children.forEach((kort, j) => {
        const lage = s.kortlagen?.[j];
        kort.position.x = lage?.x ?? 0;
        kort.position.z = lage?.z ?? 0;
        kort.rotation.y = s.slag === 'marker' ? j * Math.PI / 12 : (lage?.yaw ?? 0);
        kort.rotation.z = lage?.rygg ? Math.PI : 0;
      });
      bunt.position.set(s.c[0], s.c[1], s.c[2]); bunt.rotation.y = s.yaw ?? 0;
    });
    saker.visible = card.visible;
  }
  // De lagda korten (lagda nedan): en grupp som läggs i scenen först när det finns något att lägga; kloner av kortet som delas.
  let lagdaGrupp: T.Group | null = null;
  function lagda(kort: readonly Frame['card'][]) {
    if (!lagdaGrupp) { if (!kort.length) return; lagdaGrupp = new T.Group(); scene.add(lagdaGrupp); }
    const g = lagdaGrupp; while (g.children.length > kort.length) g.remove(g.children[g.children.length - 1]);
    while (g.children.length < kort.length) { const o = new T.Group(); o.matrixAutoUpdate = false; o.add(kortmall.clone()); g.add(o); }
    kort.forEach((k, i) => kortLage(g.children[i], k)); g.visible = card.visible;
  }
  // Nästa kort i skon (nasta nedan): en klon av kortet som delas.
  let nastaKort: T.Group | null = null;
  function nasta(k: Frame['card'] | null) {
    if (!k) { if (nastaKort) nastaKort.visible = false; return; }
    if (!nastaKort) { nastaKort = new T.Group(); nastaKort.matrixAutoUpdate = false; nastaKort.add(kortmall.clone()); scene.add(nastaKort); }
    kortLage(nastaKort, k); nastaKort.visible = card.visible;
  }

  // Stolen står bakom honom om en sparad tagning eller panelens val visar den.
  laddar('stolen');
  pose(vila, hip);
  const {stool: stolen, set: satt} = await parkStool(MODELLER.stol, scene, figure.root);
  let hud: T.SkinnedMesh | null = null; figure.root.traverse(o => { if ((o as T.SkinnedMesh).isSkinnedMesh) hud = o as T.SkinnedMesh; });

  // Spårkortets två sidor (utseendet 'nyckel'), ritade: ram, fält och märken.
  const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
  // Med ?rygg=rod är ryggen kortets riktiga: röd med vit kant och utan märken (NYCKEL.rodRygg). Då ritar filmmodellen
  // själv kortets rygg, också i farten, och efterarbetet ritar bara framsidan, som bär valören (domaren 2026-11-27: det gula
  // spårkortet gick inte att byta ut rent där hand och kort är utsmetade av farten). Framsidan är spårkortets i båda.
  const rodRygg = nyckel && prov('rygg') === 'rod';
  const sparsida = (rygg: boolean) => { const c = document.createElement('canvas'); c.width = 252; c.height = 352; const g = c.getContext('2d')!;
    if (rygg && rodRygg) { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 252, 352); g.fillStyle = hex(NYCKEL.rodRygg); g.fillRect(16, 16, 220, 320);
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return new T.MeshStandardMaterial({map: t, roughness: 0.9}); }
    g.fillStyle = hex(NYCKEL.ram); g.fillRect(0, 0, 252, 352); g.fillStyle = rygg ? hex(NYCKEL.kortrygg) : '#ffffff'; g.fillRect(20, 20, 212, 312);
    g.fillStyle = hex(NYCKEL.marke); const prick = (x: number, y: number, r: number) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
    if (rygg) { prick(126, 176, 34); prick(126, 70, 16); } else prick(54, 54, 20);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return new T.MeshStandardMaterial({map: t, roughness: 0.9}); };
  // Kortet i det vanliga utseendet, ritat här: ryggen röd och mönstrad med vit kant, som kortet i skons mynning i filmen,
  // framsidan vit med en tunn ram, och rundade hörn (Jakob 2026-11-28: "Youtubekorten ... inkluderar det omgärdande vita
  // av kortet"). Bordets eget exempelkort prövades samma dag och syntes som två kort på platsen, så kortet ritas här och
  // är ett enda. Med nyckelfärgerna står spårkortet kvar som det är, eftersom filmerna är gjorda efter det.
  const vanligSida = (ryggen: boolean) => { const c = document.createElement('canvas'); c.width = 504; c.height = 704; const g = c.getContext('2d')!;
    g.fillStyle = '#f7f5ef'; g.fillRect(0, 0, 504, 704);
    if (ryggen) { const w = c.width * RYGGTRYCK.bredd / CARD.width, h = c.height * RYGGTRYCK.langd / CARD.height;
      const x = (c.width - w) / 2, y = (c.height - h) / 2;
      g.fillStyle = '#b8333b'; g.fillRect(x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
      g.strokeStyle = 'rgba(255, 255, 255, 0.26)'; g.lineWidth = 3;
      for (let d = -c.height; d < c.width; d += 28) { g.beginPath(); g.moveTo(d, y); g.lineTo(d + h, y + h); g.stroke(); g.beginPath(); g.moveTo(d + h, y); g.lineTo(d, y + h); g.stroke(); }
      g.restore(); }
    else { g.strokeStyle = '#cfcabd'; g.lineWidth = 4; g.strokeRect(30, 30, 444, 644); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return new T.MeshStandardMaterial({map: t, roughness: 0.6}); };
  const framfarg = vanligSida(false), ryggfarg = vanligSida(true), papperskant = new T.MeshStandardMaterial({color: 0xf7f5ef, roughness: 0.65});
  /** Ett kort att rita: två ytor en tjocklek isär (framsidan ut ur kortets y, ryggen åt andra hållet), eller spårkortets skiva med nyckelfärgerna. */
  const nyttKort = (): T.Object3D => {
    if (nyckel) { const sidor = new T.MeshStandardMaterial({color: NYCKEL.ram});
      const skiva = new T.Mesh(new T.BoxGeometry(CARD.width, CARD.thickness, CARD.height, 32, 1, 44), [sidor, sidor, sparsida(false), sparsida(true), sidor, sidor]); skiva.castShadow = true; return skiva; }
    const ytor = kortytor(), fram = new T.Mesh(ytor.fram, framfarg), rygg = new T.Mesh(ytor.rygg, ryggfarg), kant = new T.Mesh(ytor.kant, papperskant);
    fram.castShadow = true; rygg.castShadow = true; kant.castShadow = true;
    const o = new T.Group(); o.add(fram, rygg, kant); return o; };
  // (kortet som delas har sin egen yta, som böjs; de lagda korten och nästa kort i skon är plana kopior av mallen)
  kortmall = nyttKort();
  card.add(nyttKort());
  /**
   * Böjer kortet som delas (rutans card.b: pilhöjden i meter tvärs kortet, böjt kring långsidan, och längs det, mitten ut åt
   * framsidan positivt). Kortets mitt står kvar och kanterna viker undan: varje punkt flyttas längs kortets normal med
   * -tvärs · (2x / bredden)² - längs · (2z / längden)². Den lokala böjningen vid tummen läggs till under kortvändningen.
   */
  bojKort = (o, b, tumfas) => { const tv = b?.[0] ?? 0, la = b?.[1] ?? 0, tum=tumbojensDjup(tumfas);
    o.traverse(m => { const mesh = m as T.Mesh; if (!mesh.isMesh) return; const g = mesh.geometry, p = g.getAttribute('position') as T.BufferAttribute;
      if ((g.userData.tv ?? 0) === tv && (g.userData.la ?? 0) === la && (g.userData.tum??0)===tum) return;
      const plan: Float32Array = g.userData.plan ??= Float32Array.from(p.array as ArrayLike<number>);
      for (let i = 0; i < p.count; i++) { const px=plan[3*i],pz=plan[3*i+2],x=px/(CARD.width/2),z=pz/(CARD.height/2);
        p.setY(i,plan[3*i+1]-tv*x*x-la*z*z+kortkantshojd(px,pz,tumfas)); }
      p.needsUpdate = true; g.computeVertexNormals(); g.userData.tv = tv; g.userData.la = la; g.userData.tum=tum; }); };

  // Bordet, för sig: det tar en stund. Måtten: livebordets kortplatser mot bordets tryckta (millimeter), bordets kant mot
  // dealern och skivans överkant.
  let bordRot: T.Object3D | null = null; const markeringar: T.Object3D[] = [];
  const bordUrl = prov('bord') ? `/dockan/bygge/modeller/bord/standardbord_${prov('bord')}.glb` : MODELLER.bord;
  const bord = loadTable(bordUrl, scene, {utanSkokort, key: nyckel ? {table: NYCKEL.bord, slask: nyckelslask, cardBack: rodRygg ? NYCKEL.rodRygg : NYCKEL.kortrygg} : undefined, progress: share => laddar(`bordet ${Math.round(share * 100)} %`)}).then(b => {
    if (!utanSkokort && !nyckel) tryckISkon(b.root, ryggfarg, papperskant);
    bordRot = b.root; markeringar.push(...b.marks);
    return {platser: b.places, maxMm: b.maxMm, kortP4Mm: b.cardP4Mm, kantZ: b.edgeZ, skivaY: b.topY};
  });
  // Dockan, kortet och skon döljs bara av ett verktyg (titta.ts --utan): bilden av bordet ensamt, som en utskuren dealer läggs på.
  const synlig = (vad: Synligt, pa: boolean) => { if (vad === 'stol') stolen.visible = pa; else if (vad === 'bord') { if (bordRot) bordRot.visible = pa; } else if (vad === 'docka') figure.root.visible = pa; else if (vad === 'kort') card.visible = pa;
    else if (vad === 'slask') bordRot?.traverse(o => { if (o.name.startsWith('kassering_')) o.visible = pa; });
    else if (vad === 'sko') bordRot?.traverse(o => { if (/^sko/.test(o.name)) o.visible = pa && !doltSkokort(o.name,utanSkokort); }); else markeringar.forEach(o => { o.visible = pa; }); };

  const ram = () => { const W = canvas.clientWidth, H = canvas.clientHeight, a = film.width / film.height;
    return W / H >= a ? {width: H * a, height: H, left: (W - H * a) / 2, top: 0} : {width: W, height: W / a, left: 0, top: (H - W / a) / 2}; };
  let fovNu = 30, filmlik = true, spelasIn = false;
  function storlek() {
    const a = film.width / film.height;
    if (spelasIn) { renderer.setPixelRatio(1); renderer.setSize(film.width, film.height, false); camera.aspect = a; camera.fov = fovNu; camera.updateProjectionMatrix(); return; }
    const W = canvas.clientWidth, H = canvas.clientHeight; renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.setSize(W, H, false); camera.aspect = W / H;
    // Spelets, platsernas och den lägre kamerans bild ryms hel: är fönstret smalare än filmens ruta vidgas vinkeln.
    camera.fov = filmlik && W / H < a ? 2 * Math.atan(Math.tan(fovNu * Math.PI / 360) * a / (W / H)) * 180 / Math.PI : fovNu;
    camera.updateProjectionMatrix();
  }
  function setKamera(k: Kamera) {
    if (k === 'fri') return; const vy = kameraVy(k); fovNu = vy.fov; filmlik = k !== 'topp'; // sidans bild ryms också hel, 2,5 m bred som Blenders
    camera.position.set(...vy.pos); camera.up.set(...(vy.upp ?? [0, 1, 0] as V3)); camera.lookAt(v(vy.mot)); storlek(); // (livebordets kamera är rullad: dess upp)
  }
  const filmstorlek = (pa: boolean) => { spelasIn = pa; storlek(); };
  /** Bildvinkeln i höjdled (grader) för den kamera som står nu, tills nästa setKamera: en närbild längre ifrån med smalare lins. */
  const bildvinkel = (grader: number) => { fovNu = grader; storlek(); };
  // Bilden tas i samma steg som den ritas: efter det får webbläsaren tömma ritytan.
  const bild = () => { renderer.render(scene, camera); return new Promise<Blob>((klar, fel) => canvas.toBlob(b => b ? klar(b) : fel(Error('Bilden kunde inte läsas ur ritytan.')), 'image/png')); };
  return {renderer, scene, camera, figure, card, bord, stol: {sank: satt.lowered, flytt: satt.moved as V3, sitsUppe: satt.seatModel, sitsNu: satt.seatNow, ryggstod: satt.backrest, knaveck: satt.knee, hoft: satt.hip as V3},
    pose, bone, hud: hud!, synlig, lagda, nasta, render: () => renderer.render(scene, camera), setKamera, storlek, filmstorlek, bildvinkel, bild, filmRam: ram, kortet: () => nyckel ? 'spårkortet (nyckelfärgerna)' : 'ritat (röd mönstrad rygg med vit kant)'};
}
