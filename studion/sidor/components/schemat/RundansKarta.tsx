"use client";

import Link from "next/link";
import {Play, Pause, ArrowUpRight} from "lucide-react";
import {useEffect, useMemo, useRef, useState} from "react";
import {EXEMPELRUNDA} from "../../../../dockan/editor/rundprov.ts";
import {CARD} from "../../../../standarden/space.ts";
import type {Rundprov} from "../../../server/rundprov.ts";
import type {Post, Schema} from "../../lib/schemat";
import {filUrl} from "../../lib/bibliotek";
import {sammaBordskort} from "../../lib/bordskort";
import {buttonClasses} from "../ui";
import {RundansVagar, antalForVag} from "./RundansVagar";
import {RundansAnkare} from "./RundansAnkare";

const tidsord = (t: number) => t.toLocaleString("sv", {maximumFractionDigits:1})+" s";
const platsord = (p: number) => p ? "Plats "+p : "Dealern";

function Bordskameran({prov, ruta, antal}: {prov: Rundprov; ruta: Rundprov["rutor"][number]; antal: string}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [textskala,setTextskala]=useState(1);
  useEffect(()=>{
    if(!ref.current)return;
    const storlek=new ResizeObserver(([box])=>setTextskala(Math.min(2.8,Math.max(1,660/Math.max(1,box.contentRect.width)))));
    storlek.observe(ref.current);return ()=>storlek.disconnect();
  },[]);
  useEffect(() => {
    const canvas=ref.current, g=canvas?.getContext("2d"); if (!canvas || !g) return;
    const bredd=860, hojd=425, skala=0.55, x=(mm:number)=>bredd/2+mm*skala, y=(mm:number)=>(mm+1575)*skala+12;
    g.setTransform(2,0,0,2,0,0);
    g.fillStyle="#151c20"; g.fillRect(0,0,bredd,hojd);
    g.beginPath(); g.moveTo(51,21);g.lineTo(809,21);g.bezierCurveTo(904,180,750,392,430,393);g.bezierCurveTo(110,392,-44,180,51,21);
    g.closePath();g.fillStyle="#193c37";g.fill();g.lineWidth=7;g.strokeStyle="#84684c";g.stroke();
    g.font=`${16*textskala}px system-ui`;g.textAlign="center";g.textBaseline="middle";
    prov.platser.forEach(([px,pz],i)=>{
      g.beginPath();g.arc(x(px),y(pz),14*textskala,0,2*Math.PI);g.lineWidth=1.5;
      g.strokeStyle=Number(antal[i+1])?"#d1b785":"#61736c";g.stroke();
      g.fillStyle=Number(antal[i+1])?"#efe4c8":"#8c9b91";g.fillText(String(i+1),x(px),y(pz));
    });
    for (const [pos,label] of [[prov.lada,"Slask"],[prov.sko,"Sko"]] as const) {
      if (!pos) continue; const [px,pz]=pos;
      g.fillStyle="#294844";g.strokeStyle="#acbfb2";g.lineWidth=1;
      g.fillRect(x(px)-21,y(pz)-26,42,52);g.strokeRect(x(px)-21,y(pz)-26,42,52);
      g.font=`${14*textskala}px system-ui`;g.fillStyle="#e1e3d4";g.fillText(label,x(px),y(pz)+26+12*textskala);
    }
    for(const id of ruta.kort){
      const [px,pz,grader,baksida,...axlar]=prov.ytor[id], rad=grader*Math.PI/180;
      const [ax,az,lx,lz]=axlar.length?axlar:[Math.cos(rad),-Math.sin(rad),Math.sin(rad),Math.cos(rad)];
      const halvBredd=CARD.width*500, halvLangd=CARD.height*500;
      g.beginPath();
      for (const [i,[a,b]] of [[-1,-1],[1,-1],[1,1],[-1,1]].entries()) {
        const u=x(px+a*ax*halvBredd+b*lx*halvLangd), v=y(pz+a*az*halvBredd+b*lz*halvLangd);
        if (i===0) g.moveTo(u,v); else g.lineTo(u,v);
      }
      g.closePath();g.fillStyle=baksida?"#bc7067":"#f2eee0";g.strokeStyle="#897d64";g.lineWidth=1.5;g.fill();g.stroke();
    }
    for(const [pos,label,color] of [[ruta.hoger,"H","#e2b56c"],[ruta.vanster,"V","#97c7bc"]] as const){
      g.beginPath();g.arc(x(pos[0]),y(pos[1]),9*textskala,0,2*Math.PI);g.fillStyle=color;g.fill();
      g.font=`bold ${11*textskala}px system-ui`;g.fillStyle="#152521";g.fillText(label,x(pos[0]),y(pos[1]));
    }
  },[prov,ruta,antal,textskala]);
  return <canvas ref={ref} width={1720} height={850} className="block h-auto w-full rounded-lg" aria-label="Rundans kort och båda händer, sett uppifrån. H är dealerns högerhand och V vänsterhand." />;
}

function SpelbarRunda({prov, antal, schema}: {prov:Rundprov; antal:string; schema:Schema}) {
  const [tid,setTid]=useState(0), [spelar,setSpelar]=useState(false);
  const starttid=useRef(0);
  useEffect(()=>{
    if(!spelar)return;
    const start=performance.now(), fran=starttid.current;
    let timer=0;
    const spela=()=>{
      const t=Math.min(prov.sekunder,fran+(performance.now()-start)/1000);
      setTid(Math.round(t*prov.fps)/prov.fps);
      if(t>=prov.sekunder)setSpelar(false);else timer=requestAnimationFrame(spela);
    };
    timer=requestAnimationFrame(spela);
    return ()=>cancelAnimationFrame(timer);
  },[spelar,prov]);
  const ruta=prov.rutor[Math.min(prov.rutor.length-1,Math.round(tid*prov.fps))];
  const aktiv=prov.delar.findLast(d=>d.start<=tid) ?? prov.delar[0];
  const gaTill=(t:number)=>{setSpelar(false);setTid(t);};
  const ankare=aktiv.steg.findLast(s=>s.start<=tid) ?? aktiv.steg[0];
  const inspelningar = useMemo(() => {
    const klipp = new Map<string, Post>();
    for (const post of schema.poster) {
      if (post.docka !== prov.docka || !post.inspelning || !post.fil) continue;
      const {rorelse, bordskort} = post.inspelning;
      if ((bordskort || post.rorelse === "KORT-IN") && !sammaBordskort(bordskort, prov.kortplatser)) continue;
      if (!klipp.has(rorelse)) klipp.set(rorelse, post);
    }
    return klipp;
  }, [schema.poster, prov.docka, prov.kortplatser]);
  const inspelat = inspelningar.get(ankare.fil);
  return <div className="space-y-4">
    <div className="flex flex-wrap items-center gap-3">
      <Link href={prov.oppna+"&spela=1"} className={buttonClasses({variant:"primary",size:"sm"})}><Play className="size-4"/> Spela hela rundan i Dockan</Link>
      <span className="text-sm text-dim">{prov.delar.reduce((n,d)=>n+d.steg.length,0)} rörelsesteg · {new Set(prov.delar.flatMap(d=>d.steg.map(s=>s.fil))).size} olika rörelsefiler</span>
    </div>
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.8fr)_minmax(210px,1fr)]">
      <section className="min-w-0">
        <Bordskameran prov={prov} ruta={ruta} antal={antal}/>
        <p className="mt-1 text-xs text-dim">Uppifrån · H och V visar höger och vänster hand.</p>
        <div className="mt-3 flex items-center gap-3">
          <button type="button" className={buttonClasses({variant:"primary",size:"sm"})} onClick={()=>{
            if(spelar){setSpelar(false);return;}starttid.current=tid>=prov.sekunder?0:tid;setTid(starttid.current);setSpelar(true);
          }}>{spelar?<Pause className="size-4"/>:<Play className="size-4"/>}{spelar?"Pausa":"Spela"}</button>
          <input className="min-w-0 flex-1 accent-[#c8aa77]" aria-label="Tid i rundan" type="range" min="0" max={prov.sekunder} step={1/30} value={tid} onChange={e=>gaTill(Number(e.target.value))}/>
          <output className="text-sm text-dim tabular-nums">{tidsord(tid)}</output>
        </div>
      </section>
      <section className="flex flex-col justify-between rounded-lg border border-line bg-well p-4">
        <div><p className="text-sm tabular-nums text-dim">{tidsord(aktiv.start)} – {tidsord(aktiv.slut)}</p>
        <h3 className="mt-1 font-display text-xl font-semibold text-ink">{aktiv.namn}</h3>
        <p className="mt-3 text-sm text-ink">{ankare.namn}</p>
        <p className="text-sm text-brass-hi">{[ankare.fran,...ankare.via.map(v=>v.ankare),ankare.till].join(" → ")}</p></div>
        <div className="mt-4">
        {ruta.bunthojd !== null && <p className="mb-2 text-sm text-dim">Buntens undersida · {(ruta.bunthojd/10).toLocaleString("sv")} cm över filten<br/>Slaskens kant · {(prov.ladkant/10).toLocaleString("sv")} cm</p>}
        <p className="mb-2 text-sm text-dim">Rundans kort i slasken · {ruta.iLadan} av {prov.kort}</p>
        <Link href={prov.oppna+"&t="+ruta.t} className={buttonClasses({variant:"secondary",size:"sm"})}>Se ögonblicket i Dockan <ArrowUpRight className="size-4"/></Link>
        {!spelar && inspelat?.fil && <details key={ankare.start} className="mt-3">
          <summary className="cursor-pointer text-sm text-brass-hi">Spela stegets inspelning</summary>
          <video aria-label={inspelat.text} controls playsInline preload="none" className="mt-2 aspect-video w-full rounded-md bg-well"
            src={filUrl(inspelat.fil) + "#t=0," + (ankare.slut - ankare.start + 1/prov.fps).toFixed(4)} />
        </details>}</div>
      </section>
    </div>
    <RundansAnkare schema={schema} prov={prov} aktiv={aktiv} steg={ankare} gaTill={gaTill}/>
    <details className="rounded-lg border border-line px-4 py-3 text-sm text-dim">
      <summary className="cursor-pointer text-ink">{prov.iLadan} av {prov.kort} till slasken · {prov.skarvar} skarvar · största hopp {prov.hoppMm.toLocaleString("sv")} mm</summary>
      <p className="mt-2">Kortens identitet kontrolleras i alla {prov.kontrollrutor} insamlingsrutor. Hoppet mäts mellan kroppspunkterna vid varje skarv.</p>
      {ankare.underlag && <p className="mt-2 text-ink">Rörelsens underlag · {ankare.underlag}</p>}
    </details>
    {prov.fel.map(f=><p key={f} role="alert" className="text-underkand">{f}</p>)}
  </div>;
}

export function RundansKarta({schema,docka,kort,lage,andra}: {schema:Schema; docka:string; kort:string|null; lage:string|null; andra:(patch:Record<string,string>)=>void}) {
  const antal=kort??EXEMPELRUNDA, avslut=lage??"vanlig";
  const nyckel=new URLSearchParams({docka,kort:antal,lage:avslut}).toString();
  const [svar,setSvar]=useState<{nyckel:string;prov?:Rundprov;fel?:string}>();
  useEffect(()=>{
    const a=new AbortController();
    fetch("/api/rundprov?"+nyckel,{signal:a.signal}).then(async r=>{
      const s=await r.json();if(!r.ok)throw Error(s.error??"Rundan kunde inte öppnas.");return s as Rundprov;
    }).then(prov=>{if(!a.signal.aborted)setSvar({nyckel,prov});}).catch(e=>{if(!a.signal.aborted)setSvar({nyckel,fel:String(e.message)});});
    return ()=>a.abort();
  },[nyckel]);
  const satt=(i:number,n:string)=>{const a=[...antal];a[i]=n;andra({rundkort:a.join("")});};
  return <section className="space-y-4 rounded-xl border border-line-strong bg-surface p-4 sm:p-5">
    <header className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="font-display text-xl font-semibold text-ink">Rundans rörelser</h2>
    <span className="text-sm text-dim">En hand per plats · digitala insatser</span></header>
    <fieldset className="flex flex-wrap items-end gap-2"><legend className="mb-2 text-sm text-dim">Kort vid rundans slut</legend>
      {Array.from({length:8},(_,p)=><label key={p} className="grid gap-1 text-xs text-dim">{platsord(p)}
        <select aria-label={"Kort för "+platsord(p).toLowerCase()} value={antal[p]??"0"} onChange={e=>satt(p,e.target.value)} className="rounded-md border border-line-strong bg-well p-2 text-sm text-ink">
          {(p?[0,2,3,4,5,6,7]:[2,3,4,5,6,7]).filter(n=>avslut==="dealer-blackjack"?n<=2:avslut==="alla-tjocka"?(p?n!==2:n===2):true).map(n=><option key={n} value={n}>{n||"Tom"}</option>)}
        </select></label>)}
    </fieldset>
    <RundansVagar lage={avslut} valj={l=>andra({rundlage:l,rundkort:antalForVag(antal,l)})}
      marker={<Link href={"/karta/?"+new URLSearchParams({vy:"schema",docka,stadium:"AVSLUT",rorelse:"MARKER-UT"})} className="text-brass-hi underline">Fysiska marker</Link>}/>
    {svar?.nyckel!==nyckel?<p role="status" className="text-sm text-dim">Spelar igenom de valda rörelserna …</p>:svar.fel?<p role="alert" className="text-sm text-underkand">{svar.fel}</p>:svar.prov?<SpelbarRunda key={nyckel} schema={schema} prov={svar.prov} antal={antal}/>:null}
  </section>;
}
