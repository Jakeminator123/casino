// The scene's control pad (group Kontrollplatta, under Dealer in the panel): the dealer's anchors laid out by where the hand
// is (the rests, the shoe and the change of hands, the card places as a grid with place 1 by the shoe to the right as in the
// picture, the dealer's own cards, the cards taken up), a path keyed in by pressing them in turn, and under it per step the
// clips of a person's film register that go there, each marked with its class, its cut-out's version, whether it was made
// for today's motion and whether it is cut out. The suggestion is chosen from the start; another clip can be chosen, and one
// chosen away is shown struck through. Spela plays the path with the scene's queue and joins, as a saved sequence
// (sida.ts choose). Jakob 2026-12-03: "en liten kontrollpad vid scenen där man skulle kunna få typ alla
// noder/ankare/stadium utplacerade, där man liksom kan knappa in en sekvens man vill spela".
//
// Everything is asked of the studio's server (studion/server/klipp-routes.ts): GET /api/klipp/rader for the registers and a
// register's clips, GET /api/klipp/vag for the path chooser (filmen/vagvaljare.ts), each time the path or a choice changes.
// Nothing here saves anything. sida.ts imports this module by itself, so that the scene stands also when it cannot be read.
import type {KlippDel, Klipprad, Klippraderna, Sekvens, Vagen} from '../studion/server/klipp-routes.ts';

/** What the pad needs of its page: the scene's camera, the dealer chosen in group Dealer, and the way to play a sequence. */
export type Plattans = {kamera: string; vald: () => string | null; spela: (vem: string, namn: string, sekvens: Sekvens) => void};
type Register = {dealer: string; namn: string; kamera: string};
type Roll = 'forval' | 'variant' | 'oklassad' | 'bort';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] => { const n = document.createElement(tag); Object.assign(n, props); n.append(...kids); return n; };
const KALLOR: Record<string, string> = {danilo: 'Danilo', frasse: 'Frasse'};
/** The places as the picture shows them: 7 to the left, 1 by the shoe to the right (the dealer's left). */
const PLATSER = [7, 6, 5, 4, 3, 2, 1], KORT = [1, 2, 3, 4, 5, 6, 7];
const VILAN: [string, string][] = [['A1', 'Vila'], ['A1S', 'Insatser'], ['A1V', 'Väntan']], SKON: [string, string][] = [['A2.3', 'Skon'], ['A2M', 'Bytet']];
/** The most anchors a path takes (klipp-routes.ts MAX_ANKARE). */
const MAX = 64;
const ROLLER: Roll[] = ['forval', 'variant', 'oklassad', 'bort'];
const ROLLORD: Record<Roll, string> = {forval: 'Förval', variant: 'Variant', oklassad: '', bort: 'Bortvald'};
const stor = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const tid = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/** An anchor of a path in plain words, for its button's hint. */
function ankaretsOrd(id: string, schema: Klippraderna['ankare']): string {
  let m;
  if ((m = /^A3P([1-7])C([1-7])$/.exec(id))) return `Plats ${m[1]}, kort ${m[2]}`;
  if ((m = /^A3DC([1-7])$/.exec(id))) return `Dealerns kort ${m[1]}`;
  if ((m = /^A4P([1-7])$/.exec(id))) return `Korten tas upp vid plats ${m[1]}`;
  return schema.find(a => a.id === id)?.namn ?? id;
}
/** The schema's form of an anchor (A3P4C1 is A3PnCm), which a stage's home is written in. */
const formen = (id: string) => id.replace(/^A3P[1-7]C[1-7]$/, 'A3PnCm').replace(/^A3DC[1-7]$/, 'A3DCm').replace(/^A4P[1-7]$/, 'A4Pn');

/**
 * The anchors the hand passes between two anchors pressed in turn, so that a path is keyed in by its cards alone (Jakob
 * 2026-12-05, of a path keyed in card by card where every step said "Inget klipp": "konstigt och opraktiskt"). No dealer goes
 * from one card straight to the next: vidare is the anchors a clip goes on to from each anchor, and the way is the one with
 * the fewest clips; where the register has no way at all, a card is reached as the dealer reaches it, a player's over the
 * shoe and the change of hands (A2.3, A2M) and his own straight from the shoe, so that the gap is said where it is. Empty when a clip goes there in one step.
 * The way never deals a card nobody pressed.
 */
const MELLAN = new Set(['A1', 'A1S', 'A1V', 'A2.3', 'A2M']);
export function mellanAnkare(vidare: ReadonlyMap<string, ReadonlySet<string>>, fran: string, till: string): string[] {
  if (vidare.get(fran)?.has(till)) return [];
  const fore = new Map<string, string>(), ko = [fran];
  // (never by way of a card nobody pressed: only the rests, the shoe and the change of hands, and, once the cards are being
  // taken up, the places they are taken up from)
  const far = (b: string) => b === till || MELLAN.has(b) || (fran.startsWith('A4') && b.startsWith('A4'));
  for (let i = 0; i < ko.length && !fore.has(till); i++) for (const b of vidare.get(ko[i]) ?? []) if (b !== fran && !fore.has(b) && far(b)) { fore.set(b, ko[i]); ko.push(b); }
  if (fore.has(till)) { const ut: string[] = []; for (let a = fore.get(till)!; a !== fran; a = fore.get(a)!) ut.unshift(a); return ut; }
  // (with no clip way at all, the schema's own: a player's card over the shoe and the change of hands, the dealer's own
  // card straight from the shoe, as the game lays them: GIV A2.3>A2M>A3PnCm and GIV A2.3>A3DCm)
  if (/^A3DC[1-7]$/.test(till)) return fran === 'A2.3' ? [] : ['A2.3'];
  if (/^A3P[1-7]C[1-7]$/.test(till)) return fran === 'A2M' ? [] : fran === 'A2.3' ? ['A2M'] : ['A2.3', 'A2M'];
  return [];
}

/** The pad: a group for the panel, which reads its registers at once. */
export function kontrollplatta(p: Plattans): HTMLFieldSetElement {
  const box = el('fieldset', {className: 'pad'}), fold = el('button', {type: 'button', className: 'fold', textContent: 'Kontrollplatta'}), body = el('div');
  fold.setAttribute('aria-expanded', 'true');
  fold.addEventListener('click', () => { body.hidden = !body.hidden; fold.setAttribute('aria-expanded', String(!body.hidden)); });
  box.append(el('legend', {}, fold), body);

  // registren: the registers from the scene's camera; reg and data: the one shown and its clips; vag: the path; valda: the clips
  // he has chosen, by the index they start at (and where they end); klass: one class, or all (undefined); svar: the chooser's
  // answer for the path; oppna: the steps whose other clips are shown; problem, spelat: what the pad says under its buttons.
  let registren: Register[] = [], reg: Register | null = null, data: Klippraderna | null = null, rader = new Map<string, Klipprad>();
  let vag: string[] = [], valda = new Map<number, {id: string; till: number}>(), klass: string | null | undefined, svar: Vagen | null = null;
  let oppna = new Set<number>(), problem = '', spelat = '', fraga = 0;
  // The anchors some clip goes through, and for each the anchors a clip goes on to from it (bort left out).
  let medKlipp = new Set<string>(), vidare = new Map<string, Set<string>>();
  // The förval the register chose itself in the answer shown (not his own), by clip.
  let automatiska = new Set<string>();

  const hamta = async <T>(url: string): Promise<T> => {
    const r = await fetch(url);
    const j = await r.json().catch(() => null) as T & {error?: string} | null;
    if (!r.ok || !j) throw Error(j?.error ?? `${r.status}`);
    return j;
  };
  async function oppnaRegister(r: Register) {
    reg = r; data = null; svar = null; vag = []; valda = new Map(); klass = undefined; oppna = new Set(); spelat = ''; problem = ''; render();
    try { data = await hamta<Klippraderna>(`/api/klipp/rader?${new URLSearchParams({dealer: r.dealer, kamera: r.kamera})}`); }
    catch (e) { problem = `${r.namn}s klipp kunde inte läsas (${(e as Error).message})`; render(); return; }
    if (reg !== r) return;
    rader = new Map(data.rader.map(x => [x.id, x])); medKlipp = new Set(); vidare = new Map();
    for (const x of data.rader) if (x.val !== 'bort') x.ankare.forEach((a, i) => { medKlipp.add(a); const b = x.ankare[i + 1]; if (b) vidare.set(a, (vidare.get(a) ?? new Set()).add(b)); });
    render();
  }
  // The chooser asked again for the path and his choices; an answer that comes after a newer question is not shown.
  function fragaVagen() {
    const n = ++fraga;
    spelat = '';
    if (!reg || vag.length < 2) { svar = null; render(); return; }
    const q = new URLSearchParams({dealer: reg.dealer, kamera: reg.kamera, ankare: vag.join(',')});
    if (valda.size) q.set('klipp', [...valda].map(([f, v]) => `${f}:${v.id}`).join(','));
    if (klass !== undefined) q.set('klass', klass ?? '');
    render();
    hamta<Vagen>(`/api/klipp/vag?${q}`).then(j => { if (n === fraga) { svar = j; problem = ''; render(); } },
      (e: Error) => { if (n === fraga) { svar = null; problem = `Vägen kunde inte läsas (${e.message})`; render(); } });
  }
  /** An anchor pressed: the way to it from the path's last anchor is put in before it (mellanAnkare); the same anchor twice is one, unless a clip stays in it. */
  function laggTill(a: string) {
    const sist = vag.at(-1);
    if (sist === a && !vidare.get(a)?.has(a)) return;
    const till = [...(sist === undefined ? [] : mellanAnkare(vidare, sist, a)), a];
    if (vag.length + till.length > MAX) return;
    vag.push(...till); fragaVagen();
  }
  /** An anchor taken out of the path: a choice that went through it goes, and those after it move one step. */
  function taBort(k: number) {
    vag.splice(k, 1);
    const ny = new Map<number, {id: string; till: number}>();
    for (const [f, v] of valda) if (v.till < k) ny.set(f, v); else if (f > k) ny.set(f - 1, {id: v.id, till: v.till - 1});
    valda = ny; oppna = new Set(); fragaVagen();
  }
  /** A clip chosen for the stretch from index i to till: the choices it overlaps go. */
  function valj(i: number, till: number, id: string) {
    for (const [f, v] of valda) if (f < till && v.till > i) valda.delete(f);
    valda.set(i, {id, till}); fragaVagen();
  }
  function spela() {
    if (!reg || !svar) return;
    const delar: KlippDel[] = svar.delar.filter(d => d.id).map(d => ({src: d.src ?? '', rad: d.rad, skrivs: d.skrivs, start: d.start, finns: d.finns, gammal: d.gammal, bort: false, ...(d.fps ? {fps: d.fps} : {})}));
    p.spela(reg.dealer, reg.namn, {id: 'vag', kamera: reg.kamera, namn: 'Vägen', fps: delar.find(d => d.fps)?.fps ?? null, bild: null, delar, fel: svar.saknas, vag: true});
    const over = svar.delar.filter(d => !d.finns).map(d => `${svar!.ankare[d.fran]} → ${svar!.ankare[d.till]}`);
    spelat = over.length ? `Hoppas över: ${over.join(', ')}` : '';
    render();
  }

  // ---- drawing ---------------------------------------------------------------------------------------------------------
  const knapp = (text: string | (Node | string)[], onclick: () => void, className = '') => { const b = el('button', {type: 'button', className, onclick}); b.append(...(typeof text === 'string' ? [text] : text)); return b; };
  const tagg = (text: string, ton = '', title = '') => el('span', {className: `tag ${ton}`, textContent: text, title});
  /** An anchor's button: pressable where a clip goes through it; marked where a clip goes on to it from the path's last anchor, and where the path is. */
  function ankaret(id: string, text: string | (Node | string)[]) {
    const schema = data?.ankare ?? [], hem = (data?.stadier ?? []).filter(s => s.hem === formen(id)).map(s => s.namn);
    const b = knapp(text, () => laggTill(id), 'a');
    b.title = `${id} · ${ankaretsOrd(id, schema)}${hem.length ? ` · ${hem.join(', ')}` : ''}`;
    b.setAttribute('aria-label', b.title);
    b.disabled = !medKlipp.has(id) || vag.length >= MAX;
    if (vag.length && vidare.get(vag.at(-1)!)?.has(id)) b.classList.add('nasta');
    if (vag.includes(id)) b.classList.add('ivag');
    return b;
  }
  const sektion = (namn: string, ...kids: Node[]) => el('div', {className: 'sect'}, el('span', {textContent: namn}), el('div', {className: 'ank'}, ...kids));
  function ankarena(): Node[] {
    const rutnat = el('div', {className: 'grid', role: 'group', ariaLabel: 'Kortplatserna'}, el('span', {textContent: 'Plats'}), ...PLATSER.map(n => el('span', {textContent: String(n)})));
    for (const m of KORT) rutnat.append(el('span', {textContent: `Kort ${m}`}), ...PLATSER.map(n => ankaret(`A3P${n}C${m}`, '')));
    rutnat.append(el('span', {textContent: 'Upp'}), ...PLATSER.map(n => ankaret(`A4P${n}`, '')));
    return [sektion('Vilan', ...VILAN.map(([id, ord]) => ankaret(id, [`${id} `, el('small', {textContent: ord})]))),
      sektion('Skon', ...SKON.map(([id, ord]) => ankaret(id, [`${id} `, el('small', {textContent: ord})]))),
      rutnat,
      sektion('Dealern', ...KORT.map(m => ankaret(`A3DC${m}`, String(m))), ankaret('A4D', 'Upp'))];
  }
  /** A clip as a row to choose: what it is in words, and its marks. */
  function klippet(id: string, roll: Roll, i: number, till: number, vald: boolean): HTMLElement {
    const r = rader.get(id), b = knapp([], () => { if (!vald) valj(i, till, id); }, `klipp${roll === 'bort' ? ' bort' : ''}`);
    b.setAttribute('aria-pressed', String(vald)); b.disabled = roll === 'bort';
    // (his own name for the clip first, where it has one; then the film it is cut from, where in it, and from whose hand)
    const namn = r ? [...(r.namn ? [stor(r.namn.replace(/-/g, ' '))] : []), stor(r.ur ?? r.rad), ...(r.sekund !== null ? [tid(r.sekund)] : []), ...(r.kalla ? [KALLOR[r.kalla] ?? r.kalla] : [])].join(' · ') : id;
    // (a förval the register chose itself, not he, is said so)
    const rollord = roll === 'forval' && automatiska.has(id) ? 'Förval, automatiskt' : ROLLORD[roll];
    const taggar = [...(rollord ? [tagg(rollord, roll === 'forval' ? 'forval' : '')] : []), ...(till > i + 1 ? [tagg(`till ${vag[till] ?? ''}`)] : [])];
    if (r) {
      taggar.push(tagg(r.klass ?? 'okänd klass', r.klass ? '' : 'warn'));
      taggar.push(r.utskuren ? tagg(`utskuren ${r.utskuren.version}`, r.utskuren.nu ? 'ok' : '', r.utskuren.nu ? 'Utskuren som i dag' : 'Utskuren i en äldre version') : tagg('inte utskuren', 'warn'));
      if (!r.aktuell) taggar.push(tagg('äldre rörelse', 'warn', 'Filmad efter en äldre version av rörelsen'));
    }
    b.append(el('span', {className: 'namn', textContent: namn}), el('span', {className: 'taggar'}, ...taggar));
    return b;
  }
  function stegen(): Node[] {
    if (!svar || svar.ankare.join(',') !== vag.join(',')) return vag.length > 1 ? [el('p', {className: 'dim', textContent: '…'})] : [];
    const s = svar, ut: Node[] = [];
    // each clip's role in its sequence, as the chooser grouped it; and the joins' words by the index where the next part starts
    const roll = new Map<string, Roll>(), skarvord = new Map<number, string[]>();
    automatiska = new Set();
    for (const st of s.steg) for (const b of st.bitar) for (const g of b.grupper) {
      if (g.forval) { roll.set(g.forval, 'forval'); if (g.forvalHans === false) automatiska.add(g.forval); }
      for (const id of g.varianter) roll.set(id, 'variant'); for (const id of g.oklassade) roll.set(id, 'oklassad'); for (const id of g.bort) roll.set(id, 'bort');
    }
    let k = 0;
    s.delar.forEach((d, i) => { const f = s.delar[i - 1]; if (i && f.id && d.id) { const sk = s.skarvar[k++]; if (sk?.ord.length) skarvord.set(d.fran, sk.ord); } });
    s.steg.forEach((st, i) => {
      const del = s.delar.find(d => d.fran === i), inne = s.delar.some(d => d.fran < i && d.till > i);
      const alla = st.bitar.flatMap(b => b.grupper.flatMap(g => [...(g.forval ? [g.forval] : []), ...g.varianter, ...g.oklassade, ...g.bort]).map(id => ({id, till: b.till, roll: roll.get(id) ?? 'oklassad' as Roll})))
        .sort((a, b) => ROLLER.indexOf(a.roll) - ROLLER.indexOf(b.roll));
      const stadier = [...new Set(alla.map(x => rader.get(x.id)?.stadium).filter(Boolean))].join(' · ');
      const steg = el('div', {className: 'steg'}, el('div', {className: 'huvud'}, `${st.fran} → ${st.till}`, ...(stadier ? [el('small', {textContent: stadier})] : [])));
      for (const ord of skarvord.get(i) ?? []) steg.append(el('p', {className: 'warn', textContent: ord}));
      if (del?.id) steg.append(klippet(del.id, roll.get(del.id) ?? 'oklassad', i, del.till, true));
      else if (del) steg.append(el('p', {className: 'warn', textContent: 'Inget klipp'}));
      else if (inne) steg.append(el('p', {className: 'dim', textContent: 'Med klippet ovan'}));
      const andra = alla.filter(x => !(del?.id === x.id && del.till === x.till));
      if (andra.length) {
        const visas = oppna.has(i);
        steg.append(knapp(visas ? 'Dölj' : `Visa ${andra.length} till`, () => { if (visas) oppna.delete(i); else oppna.add(i); render(); }, 'mer'));
        if (visas) steg.append(...andra.map(x => klippet(x.id, x.roll, i, x.till, false)));
      }
      ut.push(steg);
    });
    return ut;
  }
  function render() {
    const kids: Node[] = [];
    if (registren.length > 1) kids.push(el('div', {className: 'seg rows'}, ...registren.map(r => { const b = knapp(r.namn, () => { void oppnaRegister(r); }); b.setAttribute('aria-pressed', String(r === reg)); return b; })));
    if (data) {
      const klasser: (string | null)[] = [...data.klasser, ...(data.rader.some(r => r.klass === null) ? [null] : [])];
      if (klasser.length > 1) kids.push(el('div', {className: 'stack', role: 'group', ariaLabel: 'Klass'}, el('span', {textContent: 'Klass'}),
        el('div', {className: 'seg rows'}, ...[undefined, ...klasser].map(k => { const b = knapp(k === undefined ? 'Alla' : k ?? 'okänd', () => { klass = k; fragaVagen(); }); b.setAttribute('aria-pressed', String(k === klass)); return b; }))));
      kids.push(...ankarena());
      const rad = el('div', {className: 'vag', role: 'group', ariaLabel: 'Vägen'});
      if (!vag.length) rad.append(el('span', {className: 'dim', textContent: 'Tryck på ankarna i tur och ordning; vägen emellan (skon och handbytet) läggs in av sig själv'}));
      vag.forEach((a, k) => { if (k) rad.append(el('span', {className: 'dim', textContent: '›'})); const b = knapp(`${a} ×`, () => taBort(k)); b.title = `Ta bort ${a}`; rad.append(b); });
      kids.push(rad);
      if (svar && svar.ankare.join(',') === vag.join(',')) for (const ord of svar.saknas) kids.push(el('p', {className: 'warn', textContent: ord}));
      kids.push(...stegen());
      if (vag.length) {
        const spelaKnapp = knapp('Spela', spela);
        spelaKnapp.disabled = !svar || svar.ankare.join(',') !== vag.join(',') || !svar.delar.some(d => d.finns);
        kids.push(el('div', {className: 'btns'}, spelaKnapp, knapp('Töm', () => { vag = []; valda = new Map(); oppna = new Set(); fragaVagen(); })));
      }
    } else if (!problem) kids.push(el('p', {className: 'dim', textContent: '…'}));
    if (spelat) kids.push(el('p', {className: 'warn', textContent: spelat}));
    if (problem) kids.push(el('p', {className: 'warn', textContent: problem}));
    body.replaceChildren(...kids);
  }

  render();
  void hamta<{registren?: Register[]}>('/api/klipp/rader').then(l => {
    registren = (Array.isArray(l.registren) ? l.registren : []).filter(r => r.kamera === p.kamera);
    if (!registren.length) { problem = 'Inga klipp från scenens kamera'; render(); return; }
    void oppnaRegister(registren.find(r => r.dealer === p.vald()) ?? registren[0]);
  }, (e: Error) => { problem = `Klippen kunde inte läsas (${e.message})`; render(); });
  return box;
}
