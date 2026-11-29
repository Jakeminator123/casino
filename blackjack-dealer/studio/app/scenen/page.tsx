// Scenen (/scenen/): the 3D scene of the live table with its controls, a saved look chosen, saved and applied
// (components/scene-editor). The view reads the address,
// so it sits inside Suspense: in a static export the page is built without a query and the view is drawn in the browser.
import { Suspense } from "react";
import { SceneView } from "@/components/scene-editor/SceneView";
import { Page } from "@/components/shell";

export default function Scenen() {
  return (
    <Suspense fallback={<Page title="Scenen" full />}>
      <SceneView />
    </Suspense>
  );
}
