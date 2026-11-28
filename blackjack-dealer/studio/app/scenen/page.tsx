// Scenen (/scenen/): the 3D scene of the live table with its controls, a saved look chosen, saved and applied
// (components/scene-editor). Only in the studio on his computer: the online copy has no 3D page. The view reads the address,
// so it sits inside Suspense: in a static export the page is built without a query and the view is drawn in the browser.
import { Suspense } from "react";
import { SceneView } from "@/components/scene-editor/SceneView";
import { Page } from "@/components/shell";
import { EmptyState } from "@/components/ui";
import { isSnapshot } from "@/lib/mode";

export default function Scenen() {
  if (isSnapshot)
    return (
      <Page title="Scenen">
        <EmptyState title="Scenen finns inte i kopian">Den går på Jakobs dator.</EmptyState>
      </Page>
    );
  return (
    <Suspense fallback={<Page title="Scenen" full />}>
      <SceneView />
    </Suspense>
  );
}
