// The studio (studio/, a Next.js app) is built to static files in studion/sidor/out/, and the lab server hands them out
// under /studio/. This is the one place that turns an address into a file there. It never leaves that folder, it
// never lists it, and it hands out only the kinds of file a built studio consists of. answerFile is how the studio's
// server answers with a file (the studio's, a proof's, Spegla's films, Biblioteket's files): the whole file or the byte
// range a player asks for (byteRange), sent so that no answer leaves the file open (sendFile).
import {createReadStream} from 'node:fs';
import {realpath,stat} from 'node:fs/promises';
import type {IncomingMessage,ServerResponse} from 'node:http';
import path from 'node:path';
import {pipeline} from 'node:stream';

/**
 * Sends bytes start..end of a file whose size the caller has read and whose headers it has set. The file is opened only
 * when there is something to send to someone still asking (not for a HEAD, an empty range, or a request already cut off),
 * and pipeline closes it however the answer ends: sent, cut off by the browser, or failed. 2026-11-21: the studio's
 * prefetches, cancelled by the browser while the server was still looking the file up, were piped into a closed answer;
 * the file stayed open, and Windows refused the next build's rename of studion/sidor/out (EPERM) until the server was restarted.
 */
export function sendFile(req:IncomingMessage,res:ServerResponse,file:string,start:number,end:number):void{
 if(req.method==='HEAD'||end<start||res.writableEnded){if(!res.writableEnded)res.end();return;}
 if(res.destroyed||req.socket.destroyed){res.destroy();return;}
 pipeline(createReadStream(file,{start,end}),res,()=>{});
}

/**
 * The bytes of a file of `size` bytes that a request asks for (RFC 9110, 14): start..end, and whether that is a part.
 *   - The whole file without a Range, and for one this server does not read (another unit, several ranges, an end before
 *     the start): a server may ignore such a header. Also when If-Range names another version than lastModified.
 *   - bytes=a- and bytes=a-b from byte a; an end past the file is its last byte. bytes=-n: the last n bytes. The unit
 *     is read in any case (Bytes=0-1).
 *   - null: nothing of the file can be sent (416): a range that starts at or past its end, or the last 0 bytes.
 * Until 2026-11-30 the studio's server answered 416 to a range whose end lay past the file and to the last n bytes, and a
 * film whose player asked so stopped.
 */
export function byteRange(range:string|undefined,size:number,ifRange?:string,lastModified?:string):{start:number;end:number;partial:boolean}|null{
 const whole={start:0,end:size-1,partial:false};
 if(!range||(ifRange!==undefined&&ifRange!==lastModified))return whole;
 const m=/^bytes=(\d*)-(\d*)$/i.exec(range.trim());
 if(!m||(!m[1]&&!m[2]))return whole;
 if(!m[1]){const n=Number(m[2]);return n>0&&size>0?{start:Math.max(0,size-n),end:size-1,partial:true}:null;}
 const start=Number(m[1]),end=m[2]?Number(m[2]):Infinity;
 if(end<start)return whole;
 return start<size?{start,end:Math.min(end,size-1),partial:true}:null;
}

/**
 * Answers a GET or HEAD with a file whose size the caller has read: the whole file (200), the range asked for (206) or
 * 416 when nothing of it can be sent. head: the answer's own headers (its type, how it may be kept, Last-Modified, which
 * an If-Range is held against); Accept-Ranges, the length and the range are set here.
 */
export function answerFile(req:IncomingMessage,res:ServerResponse,file:string,size:number,head:Record<string,string>={}):void{
 const one=(v:string|string[]|undefined)=>Array.isArray(v)?v[0]:v;
 const bytes=byteRange(one(req.headers.range),size,one(req.headers['if-range']),head['Last-Modified']);
 if(!bytes){res.writeHead(416,{'Accept-Ranges':'bytes','Content-Range':`bytes */${size}`}).end();return;}
 res.writeHead(bytes.partial?206:200,{...head,'Accept-Ranges':'bytes','Content-Length':bytes.end-bytes.start+1,...bytes.partial?{'Content-Range':`bytes ${bytes.start}-${bytes.end}/${size}`}:{}});
 sendFile(req,res,file,bytes.start,bytes.end);
}

export const STUDIO_TYPES:Record<string,string>={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.txt':'text/plain; charset=utf-8','.svg':'image/svg+xml','.ico':'image/x-icon','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
export type StudioAnswer={kind:'file';file:string;type:string}|{kind:'redirect';to:string}|{kind:'unbuilt'}|{kind:'none'};

const isFile=(file:string)=>stat(file).then(s=>s.isFile(),()=>false);

// pathname: the address as asked for ("/studio/karta/"); out: the built studio. A folder is answered with its
// index.html, and a folder asked for without its closing slash is sent to the address with it, so that the page's
// own relative links keep working.
export async function resolveStudio(pathname:string,out='studion/sidor/out'):Promise<StudioAnswer>{
 if(pathname==='/studio')return {kind:'redirect',to:'/studio/'};
 if(!pathname.startsWith('/studio/'))return {kind:'none'};
 const base=await realpath(out).catch(()=>null);
 if(!base||!await isFile(path.join(base,'index.html')))return {kind:'unbuilt'};
 let wanted:string;try{wanted=decodeURIComponent(pathname.slice('/studio/'.length));}catch{return {kind:'none'};}
 if(/[\\\0:]/.test(wanted)||wanted.startsWith('/')||wanted.split('/').some(part=>part==='..'||part==='.'))return {kind:'none'};
 // Only what really lies in the built folder: a link that leads out of it is not followed.
 const inside=async(relative:string)=>{const real=await realpath(path.join(base,relative)).catch(()=>null);return real&&(real===base||real.startsWith(base+path.sep))?real:null;};
 const folder=wanted===''||wanted.endsWith('/');
 const file=await inside(folder?wanted+'index.html':wanted);
 if(file&&await isFile(file)){const type=STUDIO_TYPES[path.extname(file).toLowerCase()];return type?{kind:'file',file,type}:{kind:'none'};}
 // A view's prefetch file: the page asks for "karta/__next.karta.__PAGE__.txt", and the export writes the same segments as
 // folders, "karta/__next.karta/__PAGE__.txt". Without this every change of view would be a whole page load.
 const at=wanted.lastIndexOf('/')+1,parts=wanted.slice(at).replace(/\.txt$/,'').split('.');
 if(wanted.endsWith('.txt')&&parts[0]==='__next'&&parts.length>=3){
  const nested=await inside(`${wanted.slice(0,at)}__next.${parts[1]}/${parts.slice(2).join('/')}.txt`);
  if(nested&&await isFile(nested))return {kind:'file',file:nested,type:STUDIO_TYPES['.txt']};
 }
 if(!folder){const index=await inside(wanted+'/index.html');if(index&&await isFile(index))return {kind:'redirect',to:pathname+'/'};}
 return {kind:'none'};
}
