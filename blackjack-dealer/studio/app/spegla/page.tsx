// Spegla (/spegla/): Youtubefilmen och vår vy av samma giv på varandra, i samma takt (components/spegla). The film lies on
// his computer and the server streams it. The view reads the address, so
// it sits inside Suspense: in a static export the page is built without a query and the view is drawn in the browser.
import { Suspense } from "react";
import { Page } from "@/components/shell";
import { SpeglaView } from "@/components/spegla/SpeglaView";

export default function Spegla() {
  return (
    <Suspense fallback={<Page title="Spegla" full />}>
      <SpeglaView />
    </Suspense>
  );
}
