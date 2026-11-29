// Dockan (/dockan/): standarddockans editor inside the studio (components/workshop), started when the view opens.
import { SpeglaLank } from "@/components/spegla/SpeglaLank";
import { WorkshopView } from "@/components/workshop/WorkshopView";

export default function Dockan() {
  return <WorkshopView id="editorn" actions={<SpeglaLank />} />;
}
