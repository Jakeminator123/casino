// Dockan (/dockan/): dockans editor (dockan/editor/, its own server on 4320) inside the studio (components/workshop), started when the view opens.
import Link from "next/link";
import { buttonClasses } from "@/components/ui";
import { SpeglaLank } from "@/components/spegla/SpeglaLank";
import { WorkshopView } from "@/components/workshop/WorkshopView";

export default function Dockan() {
  return <WorkshopView id="editorn" actions={<>
    <Link href="/karta/?vy=kallsegment" className={buttonClasses({ variant: "quiet", size: "sm" })}>Källsegment</Link>
    <SpeglaLank />
  </>} />;
}
