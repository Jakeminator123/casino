"use client";

// Scenen (/scenen/): the 3D scene of the live table (table, shoe, cards, room and light) with the 3D page's own controls, in a
// frame (the server's /scenen/, scenen/sida.ts). Jakob: "jag vill att bordet och bakgrunden ska vara i 3d så att t.ex. bordets färg
// ska kunna klickas om till en ny färg". A saved look is chosen at the top and played in the frame (the 3D page reads the keys
// from its address, lib/scene-presets.ts lookQuery); what he changes in the frame's controls is saved under a name with
// "Spara som", or over his own look with "Spara" (scenen/spara-utseende.ts, against the revision read). The look is read
// from the page in the frame itself (window.scene3d, same origin): its state and the scene's defaults. Spara som never writes
// over a look: a name that is taken is said in the dialog, and writing over it is a click of its own. ?forval=<name> in the
// address chooses the look, so a look can be sent as a link; ?dealer=<vem>&sekvens=<namn> the dealer at the table and the
// sequence he plays, which go on to the 3D page and stay when another look is chosen (chosen in the frame's own group Dealer).
import { Plus, Save } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { SceneState } from "../../../../scenen/scen.ts";
import { asApiError } from "../../lib/api.ts";
import { BASE, LABEL_LIMIT, asRequest, effective, lookDifferences, overRequest, type Listed, type SaveRequest } from "../../../../scenen/utseenden.ts";
import { Page } from "../shell";
import { Button, Dialog, Select, Spinner, TextField, useToast } from "../ui";
import { listPresets, lookPage, savePreset, shipped, type DealerWords, type Preset } from "./presetApi.ts";

/** What the 3D page in the frame lays on its window (scenen/sida.ts): the look, and the dealer and sequence chosen there. */
type Framed = { scene3d?: { scene: { state: SceneState }; defaults: SceneState; dealer?: { list: unknown; chosen: { dealer: string | null; sequence: string | null } } } };
const lookIn = (frame: HTMLIFrameElement | null) => {
  try {
    const s = (frame?.contentWindow as unknown as Framed | null)?.scene3d;
    return s ? { state: { ...s.scene.state }, defaults: s.defaults } : null;
  } catch {
    return null;
  }
};
/** The dealer and sequence chosen in the frame, or null while the page there cannot be read or has not read its dealers yet (it chooses the address's then). */
const dealerIn = (frame: HTMLIFrameElement | null): DealerWords | null => {
  try {
    const d = (frame?.contentWindow as unknown as Framed | null)?.scene3d?.dealer;
    return d && d.list !== null ? { dealer: d.chosen.dealer, sekvens: d.chosen.sequence } : null;
  } catch {
    return null;
  }
};
/** The looks the store names in its problems ("Förvalet <name> håller inte: …", scenen/spara-utseende.ts), with the reason. */
const brokenLooks = (problems: readonly string[]) => new Map(problems.flatMap((p) => { const m = /^Förvalet ([a-z0-9]+(?:-[a-z0-9]+)*) /.exec(p); return m ? [[m[1], p] as const] : []; }));
const writeAddress = (forval: string, dealer: DealerWords) => {
  const query = new URLSearchParams({ forval });
  for (const word of ["dealer", "sekvens"] as const) if (dealer[word]) query.set(word, dealer[word]);
  window.history.replaceState(null, "", `${window.location.pathname}?${query}`);
};

export function SceneView() {
  const params = useSearchParams();
  const toast = useToast();
  const [presets, setPresets] = useState<Preset[]>(shipped);
  // The looks the store could not read (a room that is gone, a broken file): named in the menu with the store's reason.
  const [problems, setProblems] = useState<string[]>([]);
  const [forval, setForval] = useState(() => params.get("forval") || BASE);
  const chosen = presets.find((p) => p.name === forval) ?? null;
  // Whether the server's list has been read (or could not be): until then only the looks that ship are known.
  const [listed, setListed] = useState(false);
  const reload = useCallback(
    () =>
      listPresets()
        .then(
          (answer) => (setPresets(answer.presets), setProblems(answer.problems)),
          (error) => toast({ tone: "bad", title: "Utseendena kunde inte läsas", detail: asApiError(error).message }),
        )
        .finally(() => setListed(true)),
    [toast],
  );
  useEffect(() => void reload(), [reload]);

  // The dealer and sequence the frame is given: from this page's address, and when another look is chosen, those chosen in
  // the frame then, so that the dealer stays at the table.
  const [dealer, setDealer] = useState<DealerWords>(() => ({ dealer: params.get("dealer"), sekvens: params.get("sekvens") }));
  // The frame plays the chosen look from the 3D page's address; another look is another page in the frame. A look of his
  // own that the address names waits for the list (presetApi.ts lookPage): no other look is built in the frame first.
  const src = lookPage(forval, presets, listed, dealer);
  const frame = useRef<HTMLIFrameElement | null>(null);
  const [loaded, setLoaded] = useState<string | null>(null);
  // How many controls in the frame differ from the chosen look, read off the page every second and a half; and the dealer
  // chosen there, written into this page's address so that a link or a reload keeps him.
  const [changed, setChanged] = useState(0);
  useEffect(() => {
    let written = "";
    const read = () => {
      const now = lookIn(frame.current);
      setChanged(now && chosen ? lookDifferences(now.state, effective(now.defaults, chosen.state)).length : 0);
      const there = dealerIn(frame.current), key = there ? `${there.dealer}/${there.sekvens}` : "";
      if (there && key !== written) { written = key; writeAddress(forval, there); }
    };
    const timer = setInterval(read, 1500);
    return () => clearInterval(timer);
  }, [chosen, forval]);

  const choose = (name: string) => {
    const kept = dealerIn(frame.current) ?? dealer;
    setDealer(kept);
    setForval(name);
    writeAddress(name, kept);
  };
  const [asking, setAsking] = useState(false);
  const [label, setLabel] = useState("");
  // A name that is taken (lib/scene-presets.ts asRequest): the dialog says so, and only "Skriv över" writes over it.
  const [taken, setTaken] = useState<Listed | null>(null);
  const [busy, setBusy] = useState(false);
  const send = async (request: SaveRequest) => {
    setBusy(true);
    try {
      const kept = await savePreset(request.name, request.body, request.revision);
      await reload();
      choose(kept.name);
      setAsking(false);
      setTaken(null);
      toast({ tone: "ok", title: "Sparat", detail: kept.label });
    } catch (error) {
      toast({ tone: "bad", title: "Utseendet sparades inte", detail: asApiError(error).message });
    } finally {
      setBusy(false);
    }
  };
  const shown = () => {
    const now = lookIn(frame.current);
    if (!now) toast({ tone: "bad", title: "Scenen är inte inläst än" });
    return now;
  };
  const saveOver = (look: Listed) => {
    const now = shown();
    if (now) void send(overRequest(look, now.state, now.defaults));
  };
  const saveAs = () => {
    const now = shown();
    if (!now) return;
    const request = asRequest(label, presets, now.state, now.defaults);
    if ("error" in request) return toast({ tone: "bad", title: request.error });
    if ("taken" in request) return setTaken(request.taken);
    void send(request);
  };

  const broken = useMemo(() => brokenLooks(problems), [problems]);
  const options = useMemo(() => {
    const list = presets.map((p) => ({ value: p.name, label: p.label, hint: p.shipped ? undefined : "eget" }));
    const failing = [...broken.keys()].filter((name) => !list.some((o) => o.value === name)).map((name) => ({ value: name, label: name, hint: "håller inte", disabled: name !== forval }));
    const all = [...list, ...failing];
    return all.some((o) => o.value === forval) ? all : [...all, { value: forval, label: forval, hint: listed ? "finns inte" : undefined }];
  }, [presets, broken, forval, listed]);
  const reason = chosen ? null : (broken.get(forval) ?? null);

  return (
    <Page
      title="Scenen"
      full
      status={reason ? <span className="text-underkand">{reason}</span> : <span className={changed ? "text-brass-hi" : undefined}>{changed ? `${chosen?.label ?? forval} · ${changed} ändrade` : (chosen?.label ?? forval)}</span>}
      actions={
        <>
          <Select size="sm" aria-label="Utseende" className="w-44" value={forval} options={options} onChange={choose} />
          {chosen && !chosen.shipped ? (
            <Button size="sm" variant="secondary" icon={<Save />} loading={busy} disabled={!changed} onClick={() => saveOver(chosen)}>
              Spara
            </Button>
          ) : null}
          <Button size="sm" variant="quiet" icon={<Plus />} onClick={() => (setLabel(""), setTaken(null), setAsking(true))}>
            Spara som
          </Button>
        </>
      }
    >
      <div className="absolute inset-0 bg-well">
        {src ? <iframe key={src} ref={frame} src={src} title="Scenen" onLoad={() => setLoaded(src)} className="absolute inset-0 size-full border-0" /> : null}
        {!src || loaded !== src ? (
          <div className="pointer-events-none absolute inset-0 grid place-items-center bg-well">
            <Spinner size="sm" label={src ? "Bygger scenen" : "Läser utseendet"} />
          </div>
        ) : null}
      </div>
      <Dialog
        open={asking}
        onOpenChange={setAsking}
        title="Spara utseendet"
        footer={
          taken && !taken.shipped ? (
            <Button variant="danger" loading={busy} onClick={() => saveOver(taken)}>
              Skriv över
            </Button>
          ) : (
            <Button variant="primary" loading={busy} disabled={!!taken} onClick={saveAs}>
              Spara
            </Button>
          )
        }
      >
        <TextField
          label="Namn"
          value={label}
          maxLength={LABEL_LIMIT}
          autoFocus
          error={taken ? (taken.shipped ? `Finns redan: ${taken.label} följer med studion och skrivs inte över` : `Finns redan: ${taken.label} skrivs över`) : undefined}
          onChange={(e) => (setLabel(e.target.value), setTaken(null))}
          onKeyDown={(e) => e.key === "Enter" && !taken && saveAs()}
        />
      </Dialog>
    </Page>
  );
}
