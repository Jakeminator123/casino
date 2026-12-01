"use client";

// WorkshopView öppnar editorn medan sidhuvudet ger vägen tillbaka till samma bord i Karta.
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { buttonClasses } from "@/components/ui";
import { SpeglaLank } from "@/components/spegla/SpeglaLank";
import { WorkshopView } from "@/components/workshop/WorkshopView";

function Kartlankar() {
  const params = useSearchParams(), bord = new URLSearchParams({vy:"bord"});
  for (const key of ["docka", "bordskort", "liv"]) {
    const v = params.get(key);
    if (v !== null) bord.set(key, v);
  }
  return <>
    <Link href={`/karta/?${bord}`} className={buttonClasses({ variant: "secondary", size: "sm" })}>Välj bordskort</Link>
    <Link href="/karta/?vy=kallsegment" className={buttonClasses({ variant: "quiet", size: "sm" })}>Källsegment</Link>
    <SpeglaLank />
  </>;
}
export default function Dockan() {
  return <WorkshopView id="editorn" actions={<Kartlankar />} />;
}
