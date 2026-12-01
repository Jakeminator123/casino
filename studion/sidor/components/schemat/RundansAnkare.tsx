"use client";

import {useMemo} from "react";
import type {Rundprov} from "../../../server/rundprov.ts";
import {ankareFor, type Schema} from "../../lib/schemat";
import {cn} from "../ui";

type Del = Rundprov["delar"][number];
const tid = (t:number) => t.toLocaleString("sv",{maximumFractionDigits:2})+" s";

export function RundansAnkare({schema,prov,aktiv,steg,gaTill}: {schema:Schema; prov:Rundprov; aktiv:Del; steg:Del["steg"][number]; gaTill:(t:number)=>void}) {
  const stadier=useMemo(()=>{
    const regler=new Map(schema.rorelser.map(r=>[r.id,r.stadium]));
    const namn=new Map(schema.stadier.map(s=>[s.id,s.namn]));
    const resultat=new Map<string,Set<string>>();
    for (const p of schema.poster) {
      if (p.docka!==prov.docka || p.slag!=="lyft" || !p.fil) continue;
      const stadium=namn.get(regler.get(p.rorelse)??"");
      if (!stadium) continue;
      const fil=p.fil.split("/").pop()!.replace(/\.json$/,"");
      if (!resultat.has(fil)) resultat.set(fil,new Set());
      resultat.get(fil)!.add(stadium);
    }
    return resultat;
  },[schema,prov.docka]);
  return <section aria-label="Den valda rundans stadier och ankare" className="grid gap-3 md:grid-cols-[minmax(190px,0.8fr)_minmax(0,1.8fr)]">
    <div><h3 className="mb-2 font-semibold text-ink">Den valda rundan</h3>
      <ol aria-label="Rundans rörelser i ordning" className="ml-1 border-l border-line-strong pl-3">
        {prov.delar.map((d,i)=><li key={i} className="relative pb-1">
          <span aria-hidden className={cn("absolute -left-[17px] top-3 size-2 rounded-full",aktiv===d?"bg-brass-hi":"bg-line-strong")}/>
          <button type="button" aria-pressed={aktiv===d} onClick={()=>gaTill(d.start)}
            className={cn("block w-full rounded-md border px-2.5 py-1.5 text-left text-sm",aktiv===d?"border-brass bg-brass/10 text-brass-hi":"border-transparent text-ink hover:border-line-strong")}>
            {d.namn}<span className="block text-xs text-dim">{d.fran} → {d.till} · {tid(d.start)}</span>
          </button></li>)}
      </ol>
    </div>
    <div><h3 className="mb-2 font-semibold text-ink">Ankare i {aktiv.namn.toLocaleLowerCase("sv")}</h3>
      <ol className="divide-y divide-line rounded-md border border-line bg-well px-3">
        {aktiv.steg.map((s,i)=><li key={i} className="py-2">
          <p className={cn("text-sm",s===steg?"font-semibold text-brass-hi":"text-ink")}>{s.namn}</p>
          <p className="text-xs text-dim">{[...(stadier.get(s.fil)??[])].join(" · ")}</p>
          <div className="mt-1 flex flex-wrap items-center gap-1">
            {[{ankare:s.fran,tid:s.start},...s.via,{ankare:s.till,tid:s.slut}].map((punkt,k)=><span key={k} className="inline-flex items-center gap-1">
              {k>0 && <span aria-hidden className="text-faint">→</span>}
              <button type="button" onClick={()=>gaTill(punkt.tid)} title={(schema.ankare.find(a=>a.id===ankareFor(punkt.ankare??"",schema.ankare))?.namn??punkt.ankare)+" · ruta "+Math.round(punkt.tid*prov.fps)}
                className="rounded border border-line-strong px-1.5 py-0.5 text-xs text-ink hover:border-brass">{punkt.ankare} <span className="text-dim">{tid(punkt.tid)}</span></button>
            </span>)}
          </div>
          {s.fran === "A1" && s.till === "A1S" && aktiv.namn === "Samla till slasken" &&
            <ol className="mt-2 space-y-1">
              {prov.insamlingsklipp?.map(k => <li key={k.plats} className="flex flex-wrap items-center gap-2 text-xs">
                <button type="button" onClick={()=>gaTill(k.franRuta/prov.fps)}
                  className="rounded border border-line-strong px-2 py-1 text-ink hover:border-brass">
                  {k.plats === "slask" ? "Till slasken" : k.plats === "D" ? "Dealerns kort" : "Plats "+k.plats.slice(1)}
                </button>
                <span className="text-dim">{k.fore.iHanden} → {k.efter.iHanden} kort i handen</span>
                {k.slappRuta !== undefined && <button type="button" className="text-brass-hi underline"
                  onClick={()=>gaTill(k.slappRuta!/prov.fps)}>Se släppet</button>}
              </li>)}
            </ol>}
          </li>)}
      </ol>
    </div>
  </section>;
}
