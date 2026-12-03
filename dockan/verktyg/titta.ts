// Tittar på en rörelse i editorn utan fönster: stillbilder ur valda kameror vid valda tider, med editorns egna mått, eller
// en inspelning. För en agent som ska granska en rörelse eller göra ett klipp; Jakob använder editorn själv.
//
//   node dockan/verktyg/titta.ts --ut <mapp> [--plats 4] [--kamera spel,plats7,sida] [--tider 0,1.5,3.2]
//        Stillbilder: <kamera>-<sekunder>.png (bara bilden, utan panelen) och lage.json med editorns state() vid varje
//        tid (händernas, armbågarnas och kortets lägen i meter, vilken del, blicken, armarnas luft över bordskanten, fel).
//   node dockan/verktyg/titta.ts --spela-in hela|given|<första>-<sista> [--plats 4] [--kamera plats4] [--filmnamn <namn>] [--bildtakt 24]
//        Filmar genom editorn (delarna räknas från 0; given är kortet ut och handen tillbaka): klippen hamnar i
//        dockan/inspelningar/, och deras namn skrivs ut. --bildtakt 24 spelar in i filmmodellens 24 bilder per sekund
//        (standarden/README.md, Bildtakt, filmen) i stället för rörelsens 30: rutorna ligger jämnt från delarnas början
//        till deras slut, båda exakta, och filmens namn slutar -24bps.
//   Gemensamt: [--fart 0:1.5,1:1.2]  farten för en del     [--utan platser,stol,bord,docka,kort,sko]  dölj det
//              [--kulor]  visa handtagen     [--panel]  hela fönstret med panelen     [--storlek 1600x1000]
//              [--port <tal>]  porten för körningens egen editor (förval: en ledig, som systemet ger)
//              [--utseende nyckel]  rena färger på bakgrund, bord och kort (editor/scen.ts), för film där dealern ska skiljas ut
//              [--rygg rod]         med --utseende nyckel: kortets rygg röd med vit kant i stället för spårkortets gula, så att
//                                   filmmodellen ritar ryggen själv och efterarbetet bara framsidan
//              [--docka grund|<en persons docka, dockan/kropp/persondockor.ts>]  livebordet genom sin egen kamera
//                         (spel är livebordets, 1728 x 972, och inspelningen görs i den storleken), med grunddockan (förval)
//                         eller en persons docka. Platsen väljer dockans lyfta giv dit (förvalet i dockan/rorelser/
//                         samling-<docka>.json), --giv lyft-grund-vantan-danilo-1 (lyft-grund-p4-frasse)
//                         vilken lyft rörelse som helst; den spelas som den är, från ankare till
//                         ankare i sin egen takt. Klippen heter live-<rörelsen>-<del>-<kamera>-<docka>
//                         (kameran: kameran, sidan, uppifran, plats-N).
//                         --sekvens vantan-1,till-skon,p1,p4,p6,hem,vantan-2 (namnen efter lyft-<docka>-, för grunddockan
//                         med dealern: vantan-danilo-1,till-skon,p1-danilo,p3-frasse,hem,vantan-frasse-1; 1: väntan 1,
//                         vägen till skon, alla dockans lyfta givar närmast skon först, vägen hem och väntan 2,
//                         grunddockans förval) spelar dem efter varandra i en tagning, med korten kvar på bordet
//                         (editor/rorelse.ts sekvens). Varje rörelse ska sluta i det ankare nästa börjar i: saknas vägen
//                         till skon eller hem sätts den in (state().sekvens.broar säger var), och två halvor av en giv
//                         från olika källor stannar editorn med ett fel. Klippet heter då
//                         live-sekvens-<namnen>-hela-<kamera>-<docka> (ett namn över 80 tecken kortas och får ett kännetecken).
//              [--runda vila,4,6,d,4,6,d,vila] [--rundans-fro 3]  en runda som ordnaren sätter ihop (editorns ?runda= och
//                         ?fro=, editor/ordnare.ts): mottagarna i den ordning korten ges (1–7, d för dealern) och orden paus
//                         och vila. Vägen efter varje kort väljs efter vad som följer, och en giv lämnas för sin svans i
//                         rutan där handen lämnar kortet. state().runda säger stegen, varför vart och ett valdes och vad som
//                         saknas; fröet säger var i slingornas varv rundan börjar. Inte med --sekvens eller --giv.
//              [--kort 3]  vilket av platsens kort (editorns ?kort=, 1–7): kort 1 och 2 är hela givar, kort 3–7 spelas som
//                         samlingen säger (källans väg till handbytet följd av givens andra halva)
//              [--tagning <namn>]  öppnar en sparad tagning (editorns ?tagning=, dockan/tagningar/): dockan, rörelserna,
//                         farten, ändringarna, uttrycken, utseendet och kameran är då tagningens, och --plats, --giv, --sekvens,
//                         --docka och --utseende gäller inte. Stillbilder använder tagningens kamera som förval. Inspelningar använder kamera 4.
//                         En tagning sparas härifrån med --kor "window.editor.sparaTagning('Namnet')" efter --andring, --liv och
//                         --kor-uttrycken, och tas bort med --kor "window.editor.taBortTagning()".
//              [--film <filmens namn utan .mp4>]  öppnar tagningen som den filmen spelades in med (editorns ?film=, filen
//                         bredvid filmen i dockan/inspelningar/), som --tagning
//              [--adress "del=sist spela=1"]  fler ord till editorns adress, som de står i editor.ts huvud, med mellanslag
//                         emellan (inte med --tagning eller --film). --adress kortlager=1: korten som ett lager, ett kort
//                         ritas från att det delas ut till och med nästa ankare och inte därefter; filmen heter
//                         då …-kortlager och dess tagning bär det
//              [--kalla danilo|frasse]  givens källa (editorns ?kalla=): den källans giv till platsen och i en sekvens, i stället
//                         för samlingens förval (standardgiven, Danilos). Ett namn som säger sin källa (p4-danilo) står kvar.
//              [--utan-vridben]  underarmens vridning läggs på ForeArm som i en docka utan vridben (för att jämföra)
//              [--bord <namn>] [--modell <namn>]  en modell på prov: standardbord_<namn>.glb eller standarddocka_<namn>.glb
//                         ur dockan/bygge/modeller, för den som bygger om bordet eller dockan
//              [--liv andning,huvud,hand,kropp] [--fro 1]  de små egna rörelserna på, med slumpens frö
//              [--andring '<json>']  en ändring som window.editor.addChange tar ({"led": "hogerArmbage", "tid": 1.2,
//                         "flytt": [0.28, 0.05, 0.05]}; tid i filmens sekunder), lagd före bilderna; flera gånger för
//                         flera ändringar. Inget av det sparas: editorn spelar rörelserna som de är.
//              [--kor "<uttryck>"]  räknar ett uttryck i sidan (window.editor …) efter att allt ovan är ställt, och skriver
//                         svaret som JSON; går också utan --ut och --spela-in. Skriv det på en rad: i Windows klipps
//                         argumentet vid första radbrytningen. Ett uttryck i ansiktet vid en tid, också i en inspelning:
//                         --kor "window.editor.uttryck('koncentrerad', 1, {fran: 1.1, till: 2.2})"
//              [--uttryck leende,rynkad-panna:0.5|alla]  stillbilder av ansiktsuttryck (editor/rorelse.ts UTTRYCK, med
//                         styrka efter kolon, förval 1): en bild per uttryck, kamera och tid, <kamera>-<sekunder>-<uttryck>.png
//   Kameror: spel (livebordets kamera, plats 4), plats1 … plats7 (samma vy från de andra platserna; plats 1 vid skon), sida och topp.
//   Tider är filmens sekunder.
//   Nära en hand eller kortet, för fingrarna: narahoger, naravanster, narakort. Kameran står då --nara-fran x,y,z meter
//   från handens mitt i varje bild (förval 0,0.2,0.36: snett uppifrån spelarnas sida; -0.3,0.1,0 är från hans högra sida).
//   Med --nara-vinkel <grader> har närkameran den bildvinkeln i höjdled i stället för spelets (livebordets lins): längre
//   ifrån med smalare lins ser en hand ut som den är, nära med spelets ser den bred och utdragen ut (--nara-fran 0,0.6,1.08
//   --nara-vinkel 10 ger samma utsnitt som förvalet från tre gånger avståndet).
//   Nära ansiktet, för en blinkning eller en min: naraansikte (förval rakt framifrån, lite underifrån).
//
// Startar en egen editorserver för körningen, på en ledig port som systemet ger (eller --port), och ett headless Chrome
// under det delade låset för grafikkortet (slask/studion/gpu-och-headless.lock i huvudkopian, ett för alla arbetskopior,
// studion/verktyg/se-sidor.ts LOCK: takeLock där väntar högst tre minuter här). Körningen ger låset sin puls efter varje
// bild och varje klipp (pulseLock); ett lås utan puls i 20 minuter tas över av nästa, och då stannar den här vid sin nästa
// puls. Bara den egna servern används: den svarar /vem med den här kopians rot och processen som startades
// (editor/server.ts). Står något annat på porten, en editor ur en annan kopia eller en som någon annan har startat,
// stannar körningen med ett fel i stället för att mäta fel kopia. Det editorn skriver på sin felström går vidare till
// körningens, och en editor som inte startade säger varför. Allt stängs efter sig, också när starten faller.
import {spawn, type ChildProcess} from 'node:child_process';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {createServer as natServer, type AddressInfo} from 'node:net';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {LOCK, chromePath, pulseLock, releaseLock, takeLock} from '../../studion/verktyg/se-sidor.ts';
import {dockorna} from '../editor/dockval.ts';
import {giltigtKallsegment} from '../editor/kallmoment.ts';
import {HERE, VEM, annanPaPorten, sammaRot, vemAv, type Vem} from '../editor/server.ts';

const arg = (name: string, fallback?: string) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const flag = (name: string) => process.argv.includes(name);
const ROOT = fileURLToPath(new URL('../../', import.meta.url));
/** Porten han gav (--port), eller null: då tas en ledig när servern startas. */
const VALD_PORT = arg('--port') === undefined ? null : Number(arg('--port'));
if (VALD_PORT !== null && !(Number.isInteger(VALD_PORT) && VALD_PORT >= 1 && VALD_PORT <= 65535)) throw Error('--port tar ett heltal 1–65535 (utan --port tas en ledig).');
const plats = Number(arg('--plats', '4')), [W, H] = arg('--storlek', '1600x1000')!.split('x').map(Number);
const tagning = arg('--tagning'), film = arg('--film'), kort = arg('--kort');
if (film !== undefined && (tagning !== undefined || !/^[a-z0-9][a-z0-9-]*$/.test(film))) throw Error('--film tar filmens namn utan .mp4 (små bokstäver, siffror och bindestreck), och inte tillsammans med --tagning.');
if (tagning !== undefined && !/^[a-z0-9][a-z0-9-]*$/.test(tagning)) throw Error('--tagning tar tagningens namn: små bokstäver, siffror och bindestreck.');
if (kort !== undefined && !/^[1-7]$/.test(kort)) throw Error('--kort tar 1–7.');
const kallsegment = arg('--kallsegment');
if (kallsegment !== undefined && (!giltigtKallsegment(kallsegment) || [tagning, film, arg('--giv'), arg('--sekvens'), arg('--runda')].some(x => x !== undefined)))
  throw Error('--kallsegment tar ett segment från Karta, till exempel A-H-66, som enda rörelse.');
const adress = arg('--adress', '')!.split(' ').filter(Boolean);
if (kallsegment) adress.push('kallsegment=' + kallsegment);
if (!adress.every(ord => /^[a-z]+=[a-z0-9,.-]*$/i.test(ord))) throw Error('--adress tar adressens ord som ord=värde, med mellanslag emellan.');
/** Kameran 'tagningens' är den en öppnad tagning bär: bilden tas utan att kameran ställs om. */
const spelaIn = arg('--spela-in');
const filmnamn = arg('--filmnamn');
if (filmnamn !== undefined && (!spelaIn || !/^[a-z0-9][a-z0-9-]*$/.test(filmnamn))) throw Error('--filmnamn kräver en inspelning och ett giltigt klippnamn.');
const bildtakt = arg('--bildtakt') === undefined ? undefined : Number(arg('--bildtakt'));
if (bildtakt !== undefined && (!spelaIn || !(Number.isInteger(bildtakt) && bildtakt >= 1 && bildtakt <= 120))) throw Error('--bildtakt tar bilder per sekund (1–120, 24 för filmmodellen), och bara med --spela-in.');
const kameror = arg('--kamera', !spelaIn && (tagning || film) ? 'tagningens' : 'spel')!.split(',').filter(Boolean), tider = arg('--tider', '0')!.split(',').map(Number), ut = arg('--ut');
if (spelaIn && kameror.some(k => k !== 'plats4' && k !== 'spel')) throw Error('Nya inspelningar görs från kamera 4 (--kamera plats4).');
const fart = (arg('--fart', '') ?? '').split(',').filter(Boolean).map(x => x.split(':').map(Number)), utan = (arg('--utan', '') ?? '').split(',').filter(Boolean);
const andringar = process.argv.flatMap((x, i) => x === '--andring' ? [JSON.parse(process.argv[i + 1] ?? 'null')] : []);
if (andringar.some(a => !a || typeof a !== 'object' || typeof a.led !== 'string')) throw Error('--andring tar en ändring som JSON med minst "led".');
const kor = arg('--kor'), naraFran = arg('--nara-fran')?.split(',').map(Number), naraVinkel = arg('--nara-vinkel') === undefined ? undefined : Number(arg('--nara-vinkel')), NARA: Record<string, string> = {narahoger: 'hogerHand', naravanster: 'vansterHand', narakort: 'kort', naraansikte: 'ansikte'};
if (!spelaIn && !ut && !kor) throw Error('Säg vart bilderna ska: --ut <mapp>, eller --spela-in hela|given|<första>-<sista>, eller --kor "<uttryck>".');
if (spelaIn && !/^(?:hela|given|\d+-\d+)$/.test(spelaIn)) throw Error('--spela-in tar hela, given eller <första>-<sista>: vid livebordet spelas en lyft rörelse i taget, från ankare till ankare.');
/** Dockan (editorns ?docka=): grunddockan eller en persons docka vid livebordet (editor/dockval.ts dockorna), grunddockan utan --docka. */
const LIVEDOCKOR = dockorna(), docka = arg('--docka') ?? LIVEDOCKOR[0];
if (!LIVEDOCKOR.includes(docka)) throw Error(`--docka tar ${LIVEDOCKOR.join(', ')}, fick ${docka}.`);
const sekvens = arg('--sekvens');
if (sekvens !== undefined && (!/^[a-z0-9][a-z0-9,-]*$/.test(sekvens) || arg('--giv'))) throw Error('--sekvens tar en lista av lyfta rörelser (vantan-1,till-skon,p2,p4,hem eller 1), vid livebordet och utan --giv.');
const runda = arg('--runda'), rundansFro = arg('--rundans-fro');
if (runda !== undefined && (!/^[a-z0-9][a-z0-9,]*$/.test(runda) || sekvens !== undefined || arg('--giv'))) throw Error('--runda tar mottagarna i den ordning korten ges (1–7, d för dealern) och orden paus och vila, som vila,4,6,d,4,6,d,vila, och inte med --sekvens eller --giv.');
if (rundansFro !== undefined && (!/^\d{1,9}$/.test(rundansFro) || runda === undefined)) throw Error('--rundans-fro tar ett heltal, och bara med --runda.');
if (naraFran && (naraFran.length !== 3 || !naraFran.every(Number.isFinite))) throw Error('--nara-fran tar tre tal: x,y,z i meter.');
if (naraVinkel !== undefined && !(naraVinkel >= 2 && naraVinkel <= 90)) throw Error('--nara-vinkel tar bildvinkeln i höjdled i grader, 2–90.');
if (![plats, W, H, ...tider].every(Number.isFinite) || plats < 1 || plats > 7) throw Error('--plats tar 1–7, och --tider och --storlek tar tal.');
for (const namn of ['--giv', '--bord', '--modell', '--kalla']) { const v = arg(namn); if (v !== undefined && !/^[a-z0-9][a-z0-9_-]*$/.test(v)) throw Error(`${namn} tar ett namn (små bokstäver, siffror, - och _, utan filändelse), fick ${v}.`); }
/** Ansiktsuttrycken att ta stillbilder av: [namn, styrka]; 'alla' läses ur sidan. */
const uttrycksval = (arg('--uttryck', '') ?? '').split(',').filter(Boolean).map(x => { const [namn, s] = x.split(':'); return [namn, s === undefined ? 1 : Number(s)] as [string, number]; });
if (uttrycksval.some(([n, s]) => !/^[a-z][a-z-]*$/.test(n) || !(s >= 0 && s <= 1))) throw Error('--uttryck tar uttryckens namn med komma emellan (alla för alla), och en styrka 0–1 efter kolon: --uttryck leende,rynkad-panna:0.5.');
if (uttrycksval.length && !ut) throw Error('--uttryck är för stillbilder (med --ut). Ett uttryck i en inspelning läggs med --kor "window.editor.uttryck(namn, styrka, {fran, till})".');
if (spelaIn && kameror.some(k => NARA[k])) throw Error('Närbilderna (narahoger, naravanster, narakort, naraansikte) är stillbilder: de spelas inte in. Välj en vanlig kamera för --spela-in.');
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

/** En ledig port på den här datorn, som systemet ger den. */
const ledigPort = () => new Promise<number>((ok, fel) => { const s = natServer(); s.on('error', fel); s.listen(0, '127.0.0.1', () => { const {port} = s.address() as AddressInfo; s.close(() => ok(port)); }); });
/** Ett barn som har slutat, genom en kod eller en signal (ett som dödas med en signal behåller exitCode null). */
const slutat = (c: ChildProcess) => c.exitCode !== null || c.signalCode !== null;
/** Stänger ett barn och väntar högst tre sekunder på att det har slutat. */
const stang = (c: ChildProcess | undefined) => !c || slutat(c) ? Promise.resolve() : new Promise<void>(ok => { const t = setTimeout(ok, 3000); c.once('exit', () => { clearTimeout(t); ok(); }); c.kill(); });

// Låset: som studion/verktyg/se-sidor.ts tar det (väntar på den som har det, tar över ett som har legat i 20 minuter utan puls).
const LASRAD = `dockan/verktyg/titta.ts, plats ${plats}, ${new Date().toISOString()}, pid ${process.pid}`;
if (!await takeLock(LOCK, LASRAD, {maxWaitMs: 3 * 60 * 1000, say: rad => console.error(rad)})) throw Error(`Låset ${LOCK} är upptaget: ${await readFile(LOCK, 'utf8').catch(e => `(gick inte att läsa: ${(e as Error).message})`)}`);
/** Pulsen efter ett steg i arbetet (en bild, ett klipp, ett uttryck): ett lås som inte längre är körningens stoppar den, eftersom en annan körning då kan använda grafikkortet. */
const puls = (efter: string) => { if (!pulseLock(LOCK, LASRAD)) throw Error(`Låset ${LOCK} är inte längre den här körningens (det låg 20 minuter utan puls och togs över, eller togs bort): körningen stannar efter ${efter}.`); };
let server: ChildProcess | undefined, chrome: ChildProcess | undefined, profile: string | undefined, ws: WebSocket | undefined;
try {
  const PORT = VALD_PORT ?? await ledigPort();
  let serverFel: string | null = null, chromeFel: string | null = null;
  server = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', path.join(ROOT, 'dockan/editor/server.ts'), '--port', String(PORT)], {stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true});
  server.on('error', e => { serverFel = e.message; });
  // (det editorn skriver på sin felström, ett fel i en hämtning eller varför den inte startade, går vidare till körningens,
  // och den sista raden som säger varför står i felet när den inte startade: inte en rad ur stacken eller Nodes egen fot)
  let serverSa = ''; server.stderr!.on('data', (b: Buffer) => { process.stderr.write(b); serverSa = (serverSa + b.toString('utf8')).slice(-4000); });
  const sistSagt = () => { const rader = serverSa.split(/\r?\n/).map(x => x.trim()).filter(x => x && !/^at |^Node\.js v\d|^[\^{}[\]]+$/.test(x)).slice(-12); const rad = rader.findLast(x => /^[A-Za-z]*Error\b/.test(x)) ?? rader.at(-1); return rad ? `: ${rad}` : ''; };
  profile = await mkdtemp(path.join(tmpdir(), 'dockans-editor-chrome-'));
  chrome = spawn(chromePath(), ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--hide-scrollbars', '--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', `--window-size=${W},${H}`, 'about:blank'], {stdio: 'ignore', windowsHide: true});
  chrome.on('error', e => { chromeFel = e.message; });
  // Servern ska vara den här körningens: dockans editor, ur den här kopian av repot, i processen som startades här. Står
  // något annat på porten (en editor ur en annan arbetskopia, en som någon annan har startat, studions sidor) slutar vår
  // med ett fel, och körningen använder aldrig den som svarar i stället.
  const egen = (v: Vem | null) => !!v && v.vem === VEM && sammaRot(v.rot, ROOT) && v.pid === server!.pid;
  let vem: Vem | null = null;
  for (let i = 0; i < 60 && !egen(vem); i++) {
    await sleep(250);
    const svar = await fetch(`http://127.0.0.1:${PORT}/vem`, {signal: AbortSignal.timeout(1500)}).then(r => r.ok ? r.text() : `svar ${r.status}`).catch(() => null);
    vem = svar === null ? null : vemAv(svar);
    if (!egen(vem) && (slutat(server) || serverFel)) break; // (vår har slutat: porten är någon annans)
  }
  if (!egen(vem)) {
    // (det den skrev sist når hit efter att den har slutat: dess felström väntas in, högst en sekund)
    if (slutat(server) && !server.stderr!.readableEnded) await Promise.race([new Promise(ok => server!.stderr!.once('close', ok)), sleep(1000)]);
    const vad = !vem ? `Porten ${PORT} svarar inte${serverFel ? ` (editorn startade inte: ${serverFel})` : slutat(server) ? ` (editorn slutade med ${server.exitCode !== null ? `kod ${server.exitCode}` : `signal ${server.signalCode}`}${sistSagt()})` : sistSagt() ? ` (editorn skrev sist${sistSagt()})` : ''}.`
      : vem.vem === VEM && sammaRot(vem.rot, ROOT) ? `Porten ${PORT} har redan en editor ur den här kopian${vem.pid ? ` (process ${vem.pid})` : ''}, som den här körningen inte har startat.` : annanPaPorten(PORT, vem);
    throw Error(`${vad} Den används inte: ${VALD_PORT === null ? 'kör igen' : 'välj en annan port med --port, eller låt bli --port så tas en ledig'}.`);
  }
  let port = 0; for (let i = 0; i < 80 && !port && !chromeFel && !slutat(chrome); i++) { await sleep(250); port = Number((await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8').catch(() => '')).split(/\r?\n/)[0]) || 0; }
  if (!port) throw Error(`Chrome startade inte${chromeFel ? `: ${chromeFel}` : slutat(chrome) ? ` (det slutade med ${chrome.exitCode !== null ? `kod ${chrome.exitCode}` : `signal ${chrome.signalCode}`})` : ''}.`);
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, {method: 'PUT'})).json() as {webSocketDebuggerUrl: string};
  ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise<void>((ok, fel) => { ws!.onopen = () => ok(); ws!.onerror = () => fel(Error('DevTools svarade inte.')); });
  let nr = 0; const väntar = new Map<number, {ok(v: any): void; fel(e: Error): void}>();
  ws.onmessage = e => { const m = JSON.parse(String(e.data)), v = väntar.get(m.id); if (!v) return; väntar.delete(m.id); if (m.error) v.fel(Error(JSON.stringify(m.error))); else v.ok(m.result); };
  // (en fråga som väntar när förbindelsen stängs får aldrig sitt svar: den faller, i stället för att hålla körningen och låset för alltid)
  ws.onclose = () => { for (const v of väntar.values()) v.fel(Error('DevTools stängde förbindelsen.')); väntar.clear(); };
  const cdp = (method: string, params: object = {}) => new Promise<any>((ok, fel) => { const id = ++nr; väntar.set(id, {ok, fel}); ws!.send(JSON.stringify({id, method, params})); });
  const kör = async (kod: string) => { const r = await cdp('Runtime.evaluate', {expression: kod, awaitPromise: true, returnByValue: true}); if (r.exceptionDetails) throw Error(`${kod.slice(0, 90)}: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`); return r.result.value; };
  await cdp('Page.enable'); await cdp('Runtime.enable');
  await cdp('Page.navigate', {url: tagning || film ? `http://127.0.0.1:${PORT}/${HERE}?${tagning ? `tagning=${tagning}` : `film=${film}`}${flag('--kulor') ? '' : '&kulor=0'}${arg('--bord') ? `&bord=${arg('--bord')}` : ''}${arg('--modell') ? `&modell=${arg('--modell')}` : ''}` : `http://127.0.0.1:${PORT}/${HERE}?plats=${plats}${kort ? `&kort=${kort}` : ''}&kamera=${kameror[0]}${flag('--kulor') ? '' : '&kulor=0'}${arg('--utseende') === 'nyckel' ? `&utseende=nyckel${arg('--rygg') === 'rod' ? '&rygg=rod' : ''}` : ''}&docka=${docka}${sekvens ? `&sekvens=${sekvens}` : ''}${runda ? `&runda=${runda}${rundansFro ? `&fro=${rundansFro}` : ''}` : ''}${arg('--giv') ? `&giv=${arg('--giv')}` : ''}${arg('--kalla') ? `&kalla=${arg('--kalla')}` : ''}${arg('--bord') ? `&bord=${arg('--bord')}` : ''}${arg('--modell') ? `&modell=${arg('--modell')}` : ''}${flag('--utan-vridben') ? '&vridben=0' : ''}${adress.map(ord => `&${ord}`).join('')}`});
  for (let i = 0; ; i++) { await sleep(500); if (await kör('!!(window.editor && window.editor.ready)').catch(() => false)) break; 
    // (en sida som har stannat med ett fel, som en tagning vars rörelse inte finns längre, blir aldrig klar: felet sägs genast, med en bild av fönstret när --ut är givet)
    const stannat = String(await kör('document.documentElement.dataset.stannad ? document.querySelector("#fel").textContent : ""').catch(() => ''));
    if (stannat || i > 240) { if (stannat && ut) { await mkdir(ut, {recursive: true}); await writeFile(path.join(ut, 'fel.png'), Buffer.from((await cdp('Page.captureScreenshot', {format: 'png'})).data, 'base64')); }
      throw Error(`Editorn blev inte klar: ${stannat || '?'}`); } }
  puls('att sidan blev klar');
  for (const [del, ganger] of fart) await kör(`window.editor.fart(${del}, ${ganger})`);
  for (const vad of utan) await kör(`window.editor.visa(${JSON.stringify(vad)}, false)`);
  if (arg('--liv')) await kör(`window.editor.liv(${JSON.stringify(arg('--liv')!.split(',').filter(Boolean))}, ${Number(arg('--fro', '1'))})`);
  for (const a of andringar) await kör(`window.editor.addChange(${JSON.stringify(a)})`);

  if (kor) { console.log(JSON.stringify(await kör(kor), null, 1)); puls('uttrycket i --kor'); }
  if (spelaIn) {
    const antal = await kör('window.editor.state().delar.length'), [forst, sist] = spelaIn === 'hela' ? [0, antal - 1] : spelaIn === 'given' ? [1, antal - 1] : spelaIn.split('-').map(Number);
    const egen = kameror.includes('tagningens') ? await kör('window.editor.state().kamera') as string : '';
    // (ett klipp per kamera, ett i taget, med låsets puls efter vart och ett)
    const klipp: {fil: string; rutor: number; bytes: number}[] = [];
    for (const k of kameror) {
      const nya = await kör(`window.editor.spelaIn(${JSON.stringify([k === 'tagningens' ? egen : k])}, ${forst}, ${sist}, ${JSON.stringify({namn: filmnamn, bildtakt})})`) as typeof klipp;
      klipp.push(...nya); puls(`klippet ${nya.map(x => path.basename(x.fil)).join(', ') || `genom ${k}, som inte blev av`}`);
    }
    console.log(JSON.stringify({klipp, fel: await kör('window.editor.state().fel')}, null, 1));
  } else if (ut) {
    await mkdir(ut, {recursive: true}); const lage: Record<string, unknown> = {};
    const uttrycken: [string | null, number][] = uttrycksval.some(([n]) => n === 'alla') ? (await kör('window.editor.state().uttryck.finns') as string[]).map(n => [n, 1]) : uttrycksval.length ? uttrycksval : [[null, 1]];
    for (const k of kameror) for (const t of tider) for (const [u, styrka] of uttrycken) {
      await kör(NARA[k] ? `window.editor.setTime(${t}); window.editor.nara(${JSON.stringify(NARA[k])}, ${naraFran ? JSON.stringify(naraFran) : 'undefined'}, ${naraVinkel ?? 'undefined'})` : k === 'tagningens' ? `window.editor.setTime(${t})` : `window.editor.setKamera(${JSON.stringify(k)}); window.editor.setTime(${t})`);
      if (u) await kör(`window.editor.uttryck(${JSON.stringify(u)}, ${styrka})`); await sleep(120);
      const r = await kör('(() => { const r = document.querySelector("#yta").getBoundingClientRect(); return {x: r.left, y: r.top, width: r.width, height: r.height}; })()');
      const png = await cdp('Page.captureScreenshot', flag('--panel') ? {format: 'png'} : {format: 'png', clip: {...r, scale: 1}});
      const bild = `${k}-${t.toFixed(2)}${u ? `-${u}${styrka !== 1 ? `-${styrka}` : ''}` : ''}.png`;
      await writeFile(path.join(ut!, bild), Buffer.from(png.data, 'base64'));
      if (k === kameror[0] && u === uttrycken[0][0]) lage[t.toFixed(2)] = await kör('(() => { const s = window.editor.state(); delete s.platser; delete s.stol; return s; })()');
      puls(`bilden ${bild}`);
    }
    if (uttrycksval.length) await kör('window.editor.uttryck(null)');
    await writeFile(path.join(ut!, 'lage.json'), JSON.stringify(lage, null, 1));
    console.log(`${kameror.length * tider.length * uttrycken.length} bilder och lage.json i ${ut}`);
  }
  // (Chrome stänger ibland utan att svara på frågan om att stänga: vänta högst tre sekunder, sedan tar finally över)
  await Promise.race([cdp('Browser.close').catch(() => {}), sleep(3000)]);
} finally {
  try { ws?.close(); } catch { /* redan stängd */ }
  await Promise.all([stang(chrome), stang(server)]);
  if (profile) await rm(profile, {recursive: true, force: true, maxRetries: 5, retryDelay: 400}).catch(e => console.error(`Chromes tillfälliga profil ${profile} gick inte att ta bort: ${(e as Error).message}`));
  releaseLock(LOCK, LASRAD);
}
