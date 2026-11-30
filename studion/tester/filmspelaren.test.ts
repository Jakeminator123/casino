// Skyddar: att filmspelaren i Granska (studion/sidor/components/player/FilmPlayer.tsx) aldrig hänger på spela eller ett
// steg. Spelaren väntar på videons "seeked" efter varje hopp; en webbläsare säger inte alltid det: Chrome hoppar inte alls
// när en pausad film redan står på tiden (ett steg vid slutet av filmen, pil vänster på första rutan), och en film som
// fallerar mitt i ett hopp säger det aldrig. Förr väntade spelaren då för alltid, och spela och stegen gjorde ingenting
// mer. Videon här gör som Chrome; kopplingen till den är spelarens egen (studion/sidor/lib/seeks.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import {Seeks} from '../sidor/lib/seeks.ts';
import {frameOfTime} from '../sidor/lib/sync.ts';

const FPS = 30;
/** En video som Chrome: ett hopp till den tid en pausad video redan står på görs inte och ger inget seeked; tiden i hela mikrosekunder. */
class ChromeVideo {
  readyState = 1; duration = 4; paused = true; seeking = false; failing = false;
  private time = 0;
  onSeeked = () => {};
  get currentTime() { return this.time; }
  set currentTime(t: number) {
    const same = this.paused && Math.trunc(t * 1e6) === Math.trunc(this.time * 1e6);
    this.time = Math.trunc(t * 1e6) / 1e6;
    if (same || this.failing) return;
    this.seeking = true;
    setTimeout(() => { this.seeking = false; this.onSeeked(); }, 1);
  }
}
/** Spelaren som FilmPlayer kopplar den: en cue ställer rutan, seeked avslutar, ett fel ger upp. */
function spelare(video: ChromeVideo | null) {
  const seeks = new Seeks(() => FPS);
  let shown = 0;
  const over = () => { if (video) shown = frameOfTime(video.currentTime, FPS); seeks.settle(shown); };
  if (video) video.onSeeked = () => { if (seeks.seeked(video) === 'seeking') return; over(); };
  return {
    seeks,
    cue(f: number) { shown = f; const answered = seeks.done(); if (seeks.to(video, f) === 'there') over(); return answered; },
    fail() { seeks.drop(shown); },
  };
}
const inom = <T>(p: Promise<T>, ms = 200) => Promise.race([p, new Promise<'hänger'>(done => setTimeout(() => done('hänger'), ms))]);

test('a step to the frame the paused film already shows is answered (Chrome makes no seek, and says no seeked)', async () => {
  const video = new ChromeVideo(), p = spelare(video);
  assert.equal(await inom(p.cue(10)), 10);
  assert.equal(await inom(p.cue(10)), 10, 'the same frame again: a step at the end of the film, or back at its first frame');
  assert.equal(p.seeks.busy(), false, 'nothing left that a play would wait for');
  assert.equal(await inom(p.cue(11)), 11, 'and the next step goes on');
});

test('several steps in a row end on the last one asked for', async () => {
  const video = new ChromeVideo(), p = spelare(video);
  const all = [p.cue(3), p.cue(4), p.cue(5)];
  assert.deepEqual(await inom(Promise.all(all)), [5, 5, 5]);
  assert.equal(frameOfTime(video.currentTime, FPS), 5);
});

test('a film that fails in the middle of a seek answers its callers, and a play does not wait for it', async () => {
  const video = new ChromeVideo(), p = spelare(video);
  await p.cue(2);
  video.failing = true;
  const waiting = p.cue(20);
  p.fail();
  assert.equal(await inom(waiting), 20);
  assert.equal(p.seeks.busy(), false);
});
