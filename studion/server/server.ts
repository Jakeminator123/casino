// Studions server (http://127.0.0.1:4319): den byggda studion under /studio/, 3D-sidan under /scenen/, proven under
// /domen/prov/, de utskurna klippen som scenen spelar under /filmen/klipp/ och vägarna under /api/. Den står i repots rot, och en adress är filens väg i repot; vad som lämnas ut
// står adress för adress i studion/server/adresser.ts. studioServer är servern själv (provet studion/tester/server.test.ts
// startar den i en egen mapp); resten av filen är kommandona.
//   node studion/server/server.ts --open <sida> | --ensure | --status | --stop | --restart   (node start.ts gör det vanliga)
//   --port <n>   en annan port än 4319: en server att pröva i en arbetskopia medan hans egen går
import http from 'node:http';
import type {ProofFile} from '../sidor/lib/api.ts';
import {readFile,mkdir,writeFile,stat,unlink,realpath,readdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {spawn,spawnSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import path from 'node:path';
import {StoreError} from '../../lagret/write-lock.ts';
import {decisionStore,ANSWER_BYTES} from '../../domen/verktyg/decision-store.ts';
import {proofNotesStore,NOTE_BYTES} from '../../domen/verktyg/proof-notes-store.ts';
import {scenePresetStore} from '../../scenen/spara-utseende.ts';
import {PRESET_BYTES} from '../../scenen/utseenden.ts';
import {tabRegistry,localPath,openAddress,type Tab,type Reason} from './tab-registry.ts';
import {answerFile,resolveStudio} from './studio-files.ts';
import {PORT,SCENE_PAGE,VENDOR as vendor,forBrowser,fromStudio,mediaKind,moduleFile,movedAddress,notAnswered,portOf,staticFile,studioAddress,type StaticFile} from './adresser.ts';
import {SLASK} from './slask.ts';
import {nodeProblem} from './node-version.ts';
import {handleCasino,stopWorkshops} from './casino-routes.ts';
import {sweep} from '../../lagret/set-aside.ts';

/** The type of a file handed out as it lies, by its ending in any case (bild.JPG is a picture as bild.jpg is). */
const TYPES:Record<string,string>={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mp4':'video/mp4','.webm':'video/webm','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.json':'application/json','.webp':'image/webp'};

/**
 * The studio's server for a port: what it answers, from the folder it runs in (process.cwd(): the repo root, where the
 * commands below go first; a test's own folder). It does not listen yet. port: the one it answers as (its Host, and the
 * Origin of its pages); token: what the commands send to stop it or to show a page; stop: the tabs are told first, and
 * what is still connected after half a second is cut.
 */
export function studioServer(port:number,token:string=randomUUID()){
 const origin=`http://127.0.0.1:${port}`;
 // The 3D page, the modules and vendor files the pages ask for, the scene's media and the proofs' files: which address
 // leads to which file, and how a module is made ready for the browser, is studion/server/adresser.ts.
 const presets=scenePresetStore(process.cwd()),decisions=decisionStore(process.cwd()),proofNotes=proofNotesStore(process.cwd());
 /** A name as a proof's folder and its area are written: small letters and digits, with single hyphens. */
 const plainId=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
 /** A proof's description (proof.json): {info: null} when there is none, and a problem in his words when it is there but does not read. */
 const readProof=async(file:string):Promise<{info:any;problem:string|null}>=>{
  let text:string;try{text=await readFile(file,'utf8');}catch{return {info:null,problem:null};}
  try{return {info:JSON.parse(text),problem:null};}catch{return {info:null,problem:'Provets beskrivning går inte att läsa, så titeln och granskarens ord saknas.'};}
 };
 // A file found by its shape (a room of the register, a proof's file; adresser.ts staticFile) is sent only when it
 // really lies in its folder: a link never leads out of it. A file named one by one has no folder to hold it against.
 const lies=async(hit:StaticFile)=>{if(!hit.root)return true;try{return await realpath(hit.file)===path.join(await realpath(hit.root),...hit.parts);}catch{return false;}};
 const proofPath=async(file:string)=>{const hit=staticFile(`/${file}`);return !!hit?.root&&await lies(hit);};
 // A proof's takes (proof.json takes): the files it names as produced films or pictures that may be used; the rest is underlag.
 const proofTakes=(value:unknown)=>Array.isArray(value)?value.filter((name):name is string=>typeof name==='string'&&/^[a-z0-9][a-z0-9._-]*\.[A-Za-z0-9]+$/.test(name)&&!!mediaKind(name)):null;
 // A folder's whole room on the disk (its originals and text with it), as the storage map counts it (lagret/karta.ts), so that Prov and Biblioteket say the same size.
 const folderBytes=async(dir:string)=>{let n=0;for(const e of await readdir(dir,{withFileTypes:true,recursive:true}).catch(()=>[]))if(e.isFile())n+=(await stat(path.join(e.parentPath,e.name)).catch(()=>null))?.size??0;return n;};
 const proofs=async()=>{
  const list:unknown[]=[];
  for(const dir of await readdir('domen/prov',{withFileTypes:true}).catch(()=>[])){
   if(!dir.isDirectory()||!plainId.test(dir.name))continue;
   const base=`domen/prov/${dir.name}`,{info,problem}=await readProof(`${base}/proof.json`),files:ProofFile[]=[];let changed=0;
   // Its films and pictures, by their ending in any case (adresser.ts mediaKind). A file taken away meanwhile (a removal
   // in Biblioteket) is left out: until 2026-11-30 it failed the whole list.
   for(const entry of await readdir(base,{withFileTypes:true}).catch(()=>[])){
    const file=`${base}/${entry.name}`,kind=mediaKind(entry.name);
    if(!entry.isFile()||!kind||!await proofPath(file))continue;
    const s=await stat(file).catch(()=>null);if(!s)continue;
    const fps = kind === 'video' ? info?.fpsByFile?.[entry.name] : undefined;
    changed=Math.max(changed,s.mtimeMs);files.push({name:entry.name,path:file,kind,bytes:s.size,...(Number.isFinite(fps) && fps > 0 ? {fps} : {})});
   }
   // area: the part of the work the proof belongs to (studion/sidor/lib/proof-areas.ts), by which Prov groups them. domare: the independent judge's verdict (skill doma), never his.
   const chaptersByFile = info?.chaptersByFile && typeof info.chaptersByFile === 'object'
     ? Object.fromEntries(files.filter(f => Array.isArray(info.chaptersByFile[f.name])).map(f => [f.name, info.chaptersByFile[f.name]])) : undefined;
   list.push({id:dir.name,bytes:await folderBytes(base),area:typeof info?.area==='string'&&plainId.test(info.area)?info.area:null,title:typeof info?.title==='string'?info.title:null,description:typeof info?.description==='string'?info.description:null,labels:info?.labels&&typeof info.labels==='object'?info.labels:null,verdicts:info?.verdicts&&typeof info.verdicts==='object'?info.verdicts:null,domare:info?.domare&&typeof info.domare==='object'&&!Array.isArray(info.domare)?info.domare:null,chaptersByFile,takes:proofTakes(info?.takes),updatedAt:Math.round(changed)||null,chapters:Array.isArray(info?.chapters)?info.chapters:null,fps:Number(info?.film?.fps)||30,problem,files});
  }
  return {schemaVersion:1,proofs:list};
 };
 // The lab's pages: one tab at a time (studion/server/tab-registry.ts). A page with a stream keeps the server up for as long as it is open.
 const tabs=tabRegistry();
 // Streams and films in flight would hold the server open: the lab tab is told first, and what is still connected after half a second is cut.
 const stop=(reason:Reason='stop')=>{tabs.retire(reason);stopWorkshops();server.close();setTimeout(()=>server.closeAllConnections(),500).unref();};
 const server=http.createServer(async(req,res)=>{
  try{
   res.setHeader('Cache-Control','no-store');
   const url=new URL(req.url??'/',origin);
   // Only this server's own name, and never a page of another website in his browser (adresser.ts notAnswered).
   if(notAnswered(req.method,url.pathname,req.headers,port)){res.writeHead(403).end();return;}
   if(url.pathname==='/health'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({name:'dealer',root:process.cwd(),pid:process.pid,port,tabs:tabs.status()}));return;}
   // The commands' routes and a page's sign of life: the address first, then the method (405), then who asks (403). Until
   // 2026-11-30 a sign of life or a command from someone else was answered 405, as if the method were wrong.
   const only=(method:string)=>{if(req.method===method)return true;res.writeHead(405,{Allow:method}).end();return false;};
   const refuse=()=>{res.writeHead(403).end();};
   if(url.pathname==='/stop'){if(!only('POST'))return;if(req.headers['x-dealer-token']!==token){refuse();return;}res.end('Stopped dealer preview');stop(url.searchParams.get('restart')==='1'?'restart':'stop');return;}
   // A sign of life from a page without a stream (studion/server/flik-sidan.ts: a page driven by a test, a page in a frame), from the studio's own pages only.
   if(url.pathname==='/heartbeat'){if(!only('POST'))return;if(!fromStudio(req.headers,port)){refuse();return;}tabs.touch();res.end('ok');return;}
   // The stream of a lab page (studion/server/flik-sidan.ts), from a page of this lab only. What the server has to say to the tab goes out here.
   if(url.pathname==='/tab/events'){
    if(!only('GET'))return;
    if(req.headers['sec-fetch-site']!=='same-origin'){refuse();return;}
    const id=url.searchParams.get('id')??'',page=localPath(url.searchParams.get('page')??'/',origin);
    if(!/^[0-9a-f-]{8,40}$/.test(id)||!page){res.writeHead(400).end();return;}
    res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','Connection':'keep-alive'});res.write(': dealer lab tab\n\n');
    const tab:Tab={id,page,send:event=>{res.write(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);if(event.type==='retire')res.end();}};
    const ping=setInterval(()=>res.write(': ping\n\n'),20000);
    res.on('close',()=>{clearInterval(ping);tabs.disconnect(tab);});tabs.connect(tab);return;
   }
   // Show a page in the lab tab (node studion/server/server.ts --open): answered with whether a tab was open to show it in.
   if(url.pathname==='/tab/show'){
    if(!only('POST'))return;
    if(req.headers['x-dealer-token']!==token){refuse();return;}
    res.setHeader('Content-Type','application/json; charset=utf-8');
    let size=0;const chunks:Buffer[]=[];for await(const chunk of req){size+=chunk.length;if(size>4096){res.writeHead(413).end();return;}chunks.push(chunk);}
    let wanted:unknown;try{wanted=JSON.parse(Buffer.concat(chunks).toString('utf8')).url;}catch{wanted=null;}
    const target=localPath(wanted,origin);if(!target){res.writeHead(400).end(JSON.stringify({error:'Bara sidor i studion kan visas.'}));return;}
    res.end(JSON.stringify(tabs.show(target)));return;
   }
   if(url.pathname==='/api/anrop'){await (await import('../../filmen/betalda-anrop.ts')).servePaidCalls(req,res);return;} // Beställ (filmen/betalda-anrop.ts): the paid calls in the API key's ledger, the last balance known and the agents' day. Reads only.
   if(await handleCasino(req,res,url,origin))return; // The rest of casino (studion/server/casino-routes.ts): the workshops' servers, the measures (standarden/matt.ts) and the persons.
   if(url.pathname.startsWith('/api/lager')){await (await import('./lager-routes.ts')).handleLager(req,res,url,port,tabs.isOpen);return;} // Biblioteket (studion/server/lager-routes.ts): the map of all that is stored (lagret/karta.ts), and his hard removal (lagret/radera.ts), Prov's "Ta bort provet" among it.
   if(url.pathname==='/api/kallsegment'||url.pathname.startsWith('/api/kallsegment/')){await (await import('./kallsegment-routes.ts')).handleKallsegment(req,res,url);return;}
   if(url.pathname==='/api/klipp'||url.pathname.startsWith('/api/klipp/')){await (await import('./klipp-routes.ts')).handleKlipp(req,res,url);return;} // The 3D scene's dealers (studion/server/klipp-routes.ts): the cut-out sequences under filmen/klipp/, whose files adresser.ts hands out; and its control pad's clips and path chooser (/api/klipp/rader, /api/klipp/vag). Reads only.
   if(url.pathname==='/api/spel'||url.pathname.startsWith('/api/spel/')){await (await import('./spel-routes.ts')).handleSpel(req,res,port,url.pathname);return;} // Spelet (studion/server/spel-routes.ts): the blackjack table in memory, the game's calls ordered into a path, and a person's clips for it
   if(url.pathname==='/api/filmregister'||url.pathname.startsWith('/api/filmregister/')){await (await import('./film-routes.ts')).handleFilmregister(req,res,url,port,tabs.isOpen);return;} // Karta (studion/server/film-routes.ts): a person's clips per sekvens from the film register, and his choice of förval or variant, written from his own tab only.
   if(url.pathname==='/api/kortlagen'){
    if(req.method!=='GET'){res.writeHead(405,{Allow:'GET'}).end();return;}
    res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');
    const docka=url.searchParams.get('docka')??'grund';
    const {dockorna}=await import('../../dockan/editor/dockval.ts');
    if(!dockorna().includes(docka)){res.writeHead(400).end(JSON.stringify({error:'Okänd docka.'}));return;}
    try {const {kortlagen}=await import('./kortlagen.ts');res.end(JSON.stringify(await kortlagen(docka)));}
    catch {res.writeHead(503).end(JSON.stringify({error:'Kortens slutlägen kunde inte läsas just nu.'}));}return;
   }
   if(url.pathname==='/api/rundprov'){
    if(req.method!=='GET'){res.writeHead(405).end();return;}
    res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');
    try {const {provrundan}=await import('./rundprov.ts');res.end(JSON.stringify(await provrundan(url.searchParams.get('docka')??'viktor',url.searchParams.get('kort')??'',url.searchParams.get('lage')??'vanlig')));}
    catch(e){res.writeHead(422).end(JSON.stringify({error:(e as Error).message}));}return;
   }
   if(url.pathname==='/api/schema'){await (await import('./schema-routes.ts')).handleSchema(req,res,url);return;}
   if(url.pathname==='/api/tackning'||url.pathname.startsWith('/api/tackning/')){await (await import('./tackning-routes.ts')).handleTackning(req,res,url);return;} // Karta (studion/server/tackning-routes.ts): how much of the game a dealer has on film, counted bottom-up from the clips (filmen/spelsteg.ts).
   if(url.pathname==='/api/spegla'||url.pathname.startsWith('/api/spegla/')){await (await import('./spegla-routes.ts')).handleSpegla(req,res,url,{host:`127.0.0.1:${port}`,filma:(await import('./spegla-filma.ts')).koa});return;} // Spegla (studion/server/spegla-routes.ts): Youtubefilmen streamed where it lies, the doll's recordings and the time of each frame, on this computer's server only.
   // Saved looks of the 3D scene for the studio's view Scenen (scenen/spara-utseende.ts, scenen/utseenden/<name>.json). Any
   // page of the lab reads them; Jakob's own are written and taken away from the studio's own pages only (fromStudio),
   // against the revision last read. basgrund, which ships with the lab, is read-only.
   if(url.pathname==='/api/scene-presets'||url.pathname.startsWith('/api/scene-presets/')){
    res.setHeader('Content-Type','application/json; charset=utf-8');
    try{
     if(url.pathname==='/api/scene-presets'){if(req.method!=='GET'){res.writeHead(405).end();return;}res.end(JSON.stringify(await presets.list()));return;}
     const name=decodeURIComponent(url.pathname.slice('/api/scene-presets/'.length)),expected=typeof req.headers['if-match']==='string'?req.headers['if-match']:undefined;
     if(req.method==='GET'){res.end(JSON.stringify(await presets.load(name)));return;}
     if(req.method!=='PUT'&&req.method!=='DELETE'){res.writeHead(405).end();return;}
     if(!fromStudio(req.headers,port)){res.writeHead(403).end(JSON.stringify({error:'Spara från studion på datorn.'}));return;}
     if(req.method==='DELETE'){res.end(JSON.stringify(await presets.remove(name,expected)));return;}
     if(!req.headers['content-type']?.startsWith('application/json')){res.writeHead(415).end(JSON.stringify({error:'JSON krävs.'}));return;}
     if(Number(req.headers['content-length']??0)>PRESET_BYTES){res.writeHead(413).end(JSON.stringify({error:'Förvalet är för stort.'}));return;}
     let size=0;const chunks:Buffer[]=[];for await(const chunk of req){size+=chunk.length;if(size>PRESET_BYTES)throw new StoreError(413,'Förvalet är för stort.');chunks.push(chunk);}
     let body:unknown;try{body=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw new StoreError(400,'Förvalet är inte giltig JSON.');}
     res.end(JSON.stringify(await presets.save(name,body,expected)));
    }catch(error){res.writeHead(error instanceof StoreError?error.status:400).end(JSON.stringify({error:(error as Error).message}));}return;
   }
   if(url.pathname==='/api/proofs'&&req.method==='GET'){res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(await proofs()));return;}
   // Jakob's own word on the proofs (domen/anteckningar.json, domen/verktyg/proof-notes-store.ts) for Granska, part Prov. Any page
   // reads it; his word is written from the studio's own pages only (fromStudio), one note at a time, against that note's revision.
   if(url.pathname==='/api/proof-notes'){
    res.setHeader('Content-Type','application/json; charset=utf-8');
    try{
     if(req.method==='GET'){res.end(JSON.stringify(await proofNotes.answer()));return;}
     if(req.method!=='PUT'){res.writeHead(405).end();return;}
     if(!fromStudio(req.headers,port)){res.writeHead(403).end(JSON.stringify({error:'Skriv från studion på datorn.'}));return;}
     if(!req.headers['content-type']?.startsWith('application/json')){res.writeHead(415).end(JSON.stringify({error:'JSON krävs.'}));return;}
     if(Number(req.headers['content-length']??0)>NOTE_BYTES){res.writeHead(413).end(JSON.stringify({error:'Texten är för lång.'}));return;}
     let size=0;const chunks:Buffer[]=[];for await(const chunk of req){size+=chunk.length;if(size>NOTE_BYTES)throw new StoreError(413,'Texten är för lång.');chunks.push(chunk);}
     let body:unknown;try{body=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw new StoreError(400,'Ordet är inte giltig JSON.');}
     res.end(JSON.stringify(await proofNotes.save(body,typeof req.headers['if-match']==='string'?req.headers['if-match']:undefined)));
    }catch(error){res.writeHead(error instanceof StoreError?error.status:400).end(JSON.stringify({error:(error as Error).message}));}return;
   }
   // What waits for Jakob (domen/beslut.json, domen/verktyg/decision-store.ts) for the studio's view Beslut. Any page of the lab
   // reads it; his answer is written from the studio's own pages only (fromStudio), to the answer block of one entry, against that entry's revision.
   if(url.pathname==='/api/decisions'||url.pathname.startsWith('/api/decisions/')){
    res.setHeader('Content-Type','application/json; charset=utf-8');
    try{
     if(url.pathname==='/api/decisions'){if(req.method!=='GET'){res.writeHead(405).end();return;}res.end(JSON.stringify(await decisions.answer()));return;}
     if(req.method!=='PUT'){res.writeHead(405).end();return;}
     if(!fromStudio(req.headers,port)){res.writeHead(403).end(JSON.stringify({error:'Svara från studion på datorn.'}));return;}
     if(!req.headers['content-type']?.startsWith('application/json')){res.writeHead(415).end(JSON.stringify({error:'JSON krävs.'}));return;}
     if(Number(req.headers['content-length']??0)>ANSWER_BYTES){res.writeHead(413).end(JSON.stringify({error:'Svaret är för stort.'}));return;}
     const id=decodeURIComponent(url.pathname.slice('/api/decisions/'.length));
     let size=0;const chunks:Buffer[]=[];for await(const chunk of req){size+=chunk.length;if(size>ANSWER_BYTES)throw new StoreError(413,'Svaret är för stort.');chunks.push(chunk);}
     let body:unknown;try{body=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw new StoreError(400,'Svaret är inte giltig JSON.');}
     res.end(JSON.stringify(await decisions.save(id,body,typeof req.headers['if-match']==='string'?req.headers['if-match']:undefined)));
    }catch(error){res.writeHead(error instanceof StoreError?error.status:400).end(JSON.stringify({error:(error as Error).message}));}return;
   }
   if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405).end();return;}
   // The modules (studion/server/adresser.ts moduleFile): the page's own, the standard's three under /standarden/, and three.js.
   const moduleAt=moduleFile(url.pathname);
   if(moduleAt){
    let source:string;try{source=await readFile(moduleAt,'utf8');}catch{res.writeHead(404).end();return;}
    res.setHeader('Content-Type','text/javascript; charset=utf-8');res.end(vendor[url.pathname]?source:forBrowser(source));return;
   }
   // The studio (studion/sidor/, built to static files): everything under /studio/ is read from studion/sidor/out/ (studion/server/studio-files.ts).
   // It is a client of this server like the lab's own pages: same origin, same routes, same single tab.
   let file:string,type:string;
   const studio=url.pathname==='/studio'||url.pathname.startsWith('/studio/')?await resolveStudio(url.pathname):null;
   if(studio){
    if(studio.kind==='redirect'){res.writeHead(301,{Location:studio.to+url.search}).end();return;}
    if(studio.kind==='unbuilt'){res.writeHead(503,{'Content-Type':'text/html; charset=utf-8'}).end('<!doctype html><html lang="sv"><meta charset="utf-8"><meta http-equiv="refresh" content="3"><title>Dealer Studio · byggs om</title><body style="margin:0;height:100vh;display:grid;place-items:center;background:#0d0f0e;color:#e8ece9;font:15px system-ui,sans-serif"><div style="max-width:34rem;padding:1.5rem;text-align:center"><p style="font-size:17px">Studion byggs om just nu. Sidan försöker igen var tredje sekund.</p><p style="opacity:.7">Kommer den inte tillbaka inom ett par minuter är studion inte byggd på den här datorn: kör <code>npm --prefix studion/sidor ci</code> och <code>npm --prefix studion/sidor run build</code>. <a style="color:#d9b96a" href="'+SCENE_PAGE+'">Till 3D-sidan</a></p></div></body></html>');return;}
    if(studio.kind==='none'){res.writeHead(404).end();return;}
    file=studio.file;type=studio.type;
   }else{
    // The studio is the lab: "/" and /lab.html, the first lab page's old address, lead to the studio view (studioAddress).
    const moved=studioAddress(url.pathname,url.searchParams);
    if(moved&&(req.method==='GET'||req.method==='HEAD')){res.writeHead(302,{Location:moved,'Cache-Control':'no-store'}).end();return;}
    // The 3D page's old address, and its folder without the closing slash, lead to it with what was asked for kept.
    const page=movedAddress(url.pathname);
    if(page){res.writeHead(302,{Location:page+url.search,'Cache-Control':'no-store'}).end();return;}
    // A file as it lies: the 3D page, the scene's named files, a room or a proof's file. Nothing else is handed out.
    const hit=staticFile(url.pathname);
    if(!hit||!await lies(hit)){res.writeHead(404).end();return;}
    file=hit.file;
    type=TYPES[path.extname(file).toLowerCase()]??'application/octet-stream';
   }
   const size=await stat(file).then(s=>s.isFile()?s.size:-1,()=>-1);
   if(size<0){res.writeHead(404).end();return;} // allowed, but not on this machine
   // The whole file or the byte range a player asks for (studio-files.ts answerFile), opened only when there is something
   // to send and closed however the answer ends (a cancelled prefetch held studion/sidor/out open).
   answerFile(req,res,file,size,{'Content-Type':type});
  }catch(error){
   // Said where it is seen: in the answer, which the studio's page shows, and in the server's own output. Until
   // 2026-11-30 it was an empty 500, and nobody learnt what had failed.
   console.error(`${req.method} ${req.url}: ${(error as Error)?.stack??error}`);
   if(!res.headersSent)res.writeHead(500,{'Content-Type':'application/json; charset=utf-8'}).end(JSON.stringify({error:`Något gick fel i servern: ${(error as Error)?.message??error}`}));else res.end();
  }
 });
 return {server,stop,tabs,token};
}

// The commands, when this file is run (a test imports studioServer only, and import.meta.main is false then). A Node too
// old to know import.meta.main says undefined: it comes in here and is stopped by the version check with words, instead
// of starting nothing (studion/server/node-version.ts). Everything is counted from the repo root, found from this file's
// own place: no command depends on where it is typed.
if(import.meta.main!==false){
 const wrongNode=nodeProblem();if(wrongNode){console.error(wrongNode);process.exit(1);}
 process.chdir(path.resolve(import.meta.dirname,'../..'));
 const given=process.argv.slice(2);
 let port:number;try{port=portOf(given);}catch(error){console.error((error as Error).message);process.exit(2);}
 // A trial server on another port keeps its own status file, so that it never takes the one of the server on 4319.
 const origin=`http://127.0.0.1:${port}`,state=port===PORT?'.runtime/preview.json':`.runtime/preview-${port}.json`;
 const args=given.filter((word,i)=>word!=='--port'&&given[i-1]!=='--port'),has=(flag:string)=>args.includes(flag);
 /** The words that start this server: its script from the repo root, and its port when it is not 4319. */
 const START=['studion/server/server.ts',...(port===PORT?[]:['--port',String(port)])];
 // The same checkout, whatever case the shell wrote the drive letter in (Git Bash and PowerShell differ on Windows).
 const sameRoot=(a:unknown,b:string)=>typeof a==='string'&&(process.platform==='win32'?path.resolve(a).toLowerCase()===path.resolve(b).toLowerCase():path.resolve(a)===path.resolve(b));
 const readState=async()=>{try{return JSON.parse(await readFile(state,'utf8')) as {root?:string;token?:string};}catch{return null;}};
 const health=async()=>{try{const r=await fetch(origin+'/health',{signal:AbortSignal.timeout(1500)});return r.ok?await r.json() as {name?:string;root?:string}:null;}catch{return null;}};
 // Starts the server as its own process, without a window, with scratch in this checkout, and waits until it
 // answers. It stays up until it is told to stop. On Windows a child started by Node inherits
 // the caller's open handles, so a server started that way would hold the caller's output pipe and a command that reads it
 // (an agent's shell, "| more") would never end. Start-Process hands the start to the shell, which passes no handles on.
 const startServer=async()=>{
  const scratch=path.resolve('.runtime/tmp');await mkdir(scratch,{recursive:true});const env={...process.env,TEMP:scratch,TMP:scratch};
  const quote=(text:string)=>`'${text.replaceAll("'","''")}'`;
  // A start that cannot be made (no PowerShell) is said with its reason, not as a crash of this command.
  let failed:Error|null=null;
  if(process.platform==='win32')spawn('powershell.exe',['-NoProfile','-NonInteractive','-Command',`Start-Process -FilePath ${quote(process.execPath)} -ArgumentList ${START.map(quote).join(',')} -WorkingDirectory ${quote(process.cwd())} -WindowStyle Hidden`],{env,stdio:'ignore',windowsHide:true}).on('error',error=>{failed=error;});
  else spawn(process.execPath,START,{cwd:process.cwd(),env,detached:true,stdio:'ignore'}).on('error',error=>{failed=error;}).unref();
  for(let i=0;i<60&&!failed;i++){await new Promise(done=>setTimeout(done,250));if(await health())return;}
  throw Error(`Servern startade inte${failed?`: ${(failed as Error).message}`:'.'}`);
 };
 // A checkout without the studio's build (a new machine, a fresh clone) builds it once before the lab opens. The studio is
 // built in place, in studion/sidor/out; after a change to studion/sidor/ it is built again with npm --prefix studion/sidor run build.
 const ensureStudio=()=>{
  if(existsSync('studion/sidor/out/index.html'))return;
  // npm is a .cmd on Windows and runs only through the shell there; the words are fixed, so the line is given whole.
  const npm=(argv:string[])=>{const line=`npm ${argv.join(' ')}`;if((process.platform==='win32'?spawnSync(line,{stdio:'inherit',shell:true,windowsHide:true}):spawnSync('npm',argv,{stdio:'inherit'})).status!==0)throw Error(`${line} misslyckades.`);};
  if(!existsSync('studion/sidor/node_modules')){console.log('Installerar studions paket (en gång).');npm(['--prefix','studion/sidor','ci']);}
  console.log('Bygger studion (en gång, ungefär en minut).');npm(['--prefix','studion/sidor','run','build']);
 };
 if(has('--restart')){
  // A new server for changed server code, without losing the lab tab: the tab is told, waits and reloads by itself.
  const alive=await health();
  if(alive&&(alive.name!=='dealer'||!sameRoot(alive.root,process.cwd())))throw Error('Porten svarar från en annan server än den här mappens: stoppa den först.');
  if(alive){const s=await readState();if(!s?.token)throw Error('Servern svarade inte på kommandot: försök igen.');
   const r=await fetch(origin+'/stop?restart=1',{method:'POST',headers:{'x-dealer-token':s.token}});if(!r.ok)throw Error('Servern svarade inte på kommandot: försök igen.');
   for(let i=0;i<40&&await health();i++)await new Promise(done=>setTimeout(done,250));}
  await startServer();console.log(alive?'Servern är omstartad; flikarna laddar om sig själva.':'Servern är startad.');
 }else if(has('--stop')||has('--status')){
  const alive=await health();
  // Not running is an answer, not a failure; a status file left by a server that was killed is cleared on the way.
  if(!alive){const s=await readState();if(s&&sameRoot(s.root,process.cwd()))await unlink(state).catch(()=>{});console.log('Servern är inte igång.');}
  else if(alive.name!=='dealer'||!sameRoot(alive.root,process.cwd()))throw Error('Porten svarar från en annan server än den här mappens: stoppa den först.');
  else if(has('--status'))console.log(`Studion går: ${origin}/studio/`);
  else{const s=await readState();if(!s?.token)throw Error('Servern svarade inte på kommandot: försök igen.');
   const r=await fetch(origin+'/stop',{method:'POST',headers:{'x-dealer-token':s.token}});
   if(!r.ok)throw Error('Servern svarade inte på kommandot: försök igen.');console.log(await r.text());}
 }else if(has('--ensure')){
  // Before a link to the lab is handed to Jakob: the server is started if it is not running, and no tab is opened or moved.
  const alive=await health();
  if(alive&&(alive.name!=='dealer'||!sameRoot(alive.root,process.cwd())))throw Error('Porten svarar från en annan server än den här mappens: stoppa den först.');
  ensureStudio();if(!alive)await startServer();console.log(alive?`Servern går: ${origin}`:`Servern är startad: ${origin}`);
 }else if(has('--open')){
  // The one way to put a lab page in front of Jakob: node studion/server/server.ts --open "/studio/granska/?prov=<id>" (npm start does
  // this with the studio). The server is started if it is not running, the page is shown in the lab tab that is
  // already open, and only when there is none is a tab opened. Opening the address itself adds a tab every time. A page
  // with several words is safest given as words of their own (… --open /studio/granska/ prov=x fil=a.mp4; openAddress):
  // a shell on Windows runs what follows an unquoted & as a command of its own.
  const target=openAddress(args,origin);
  if(!target)throw Error('Ange en sida i studion, till exempel /studio/granska/?prov=<id>');
  let alive=await health();
  if(alive&&(alive.name!=='dealer'||!sameRoot(alive.root,process.cwd())))throw Error('Porten svarar från en annan server än den här mappens: stoppa den först.');
  ensureStudio();if(!alive)await startServer();
  let s=await readState();for(let i=0;i<20&&!s?.token;i++){await new Promise(done=>setTimeout(done,100));s=await readState();}
  const r=await fetch(origin+'/tab/show',{method:'POST',headers:{'x-dealer-token':s?.token??'','content-type':'application/json'},body:JSON.stringify({url:target})});
  if(!r.ok)throw Error('Servern svarade inte på kommandot: försök igen.');
  if((await r.json() as {reused:boolean}).reused)console.log(`Visas i den nyaste öppna fliken: ${origin}${target}`);
  else{
   // (rundll32 hands the address to his browser; it is no console program, so no window of its own opens)
   const [command,list]:[string,string[]]=process.platform==='win32'?['rundll32',['url.dll,FileProtocolHandler',origin+target]]:process.platform==='darwin'?['open',[origin+target]]:['xdg-open',[origin+target]];
   spawn(command,list,{detached:true,stdio:'ignore'}).on('error',error=>console.error(`Fliken kunde inte öppnas (${error.message}): öppna ${origin}${target}`)).unref();console.log(`Öppnade en flik: ${origin}${target}`);
  }
 }else{
  const {server,stop,token}=studioServer(port);
  // The server stays up until it is told to stop (npm run stop, --stop). It used to stop a minute after the last lab tab
  // closed, and then every link Jakob was given led to a refused connection until someone started it again.
  // The port is taken: by this lab's own server (nothing to do), or by something else (an error).
  server.on('error',async(error:NodeJS.ErrnoException)=>{const mine=error.code==='EADDRINUSE'?await health():null;
   if(mine?.name==='dealer'&&sameRoot(mine.root,process.cwd()))console.log(`Servern går redan: ${origin}`);else{console.error(error.message);process.exitCode=1;}});
  server.on('close',()=>{void unlink(state).catch(()=>{});});
  server.listen(port,'127.0.0.1',async()=>{await mkdir('.runtime',{recursive:true});await writeFile(state,JSON.stringify({root:process.cwd(),port,pid:process.pid,parent:process.ppid,executable:process.execPath,script:'studion/server/server.ts',startedAt:new Date().toISOString(),token}));
  // The slask's net for forgotten work (slask/slask.ts stada: what has not changed for three days goes; work that is done
  // goes when its doer says klar), run at start and every third hour while the server is up: every project's part of
  // the casino slask, or this project's own where DEALER_SLASK points elsewhere. granska/ is never touched.
  if (existsSync(SLASK)) {
    const args = ['slask/slask.ts', 'stada'];
    if (process.env.DEALER_SLASK) args.push('--studion');
    const clean = () => spawn(process.execPath, args, {cwd: process.cwd(), stdio: 'ignore', windowsHide: true})
      .on('error', error => console.error(`Slasken kunde inte städas: ${error.message}`));
    clean();
    setInterval(clean, 3 * 36e5).unref();
  }
  // A hard deletion that a stop left half done is put right at every start (lagret/set-aside.ts sweep: its texts from the
  // step's log, then its files). One that waits for a person or an agent (somebody wrote a register after the stop) is
  // said here. Nothing is removed by itself: the one who makes something removes what is rejected (lagret/radera.ts).
  sweep(process.cwd()).then(notes=>{for(const waiting of notes)console.error(`${waiting.beslut?"Väntar på ett beslut":"Rättas vid nästa radering"}: ${waiting.text}`);},error=>console.error(`Raderingar åt sidan kunde inte rättas: ${(error as Error).message}`));
  console.log(origin);});
  process.on('SIGINT',()=>stop());process.on('SIGTERM',()=>stop());
 }
}
