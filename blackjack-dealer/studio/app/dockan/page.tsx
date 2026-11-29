// Dockan (/dockan/): dockans editor (../../../../dockan/editor/, its own server on 4320) inside the studio (components/workshop), started when the view opens.
import { SpeglaLank } from "@/components/spegla/SpeglaLank";
import { WorkshopView } from "@/components/workshop/WorkshopView";

export default function Dockan() {
  return <WorkshopView id="editorn" actions={<SpeglaLank />} />;
}
