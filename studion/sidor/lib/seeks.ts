// The seeks of one film shown frame by frame (components/player/FilmPlayer.tsx): one seek in flight at a time, the
// newest wish waiting for it, and the promises of the callers (a cue, a step, a play) answered when the seeks are over.
// The whole tie between a seek and those who wait for it is here; the player only hands over its video's events
// (seeked to seeked(), an error to drop()) and says, through attach(), what a seek that is over does on screen.
// Pure: no React, no DOM; a test gives its own video (studion/tester/filmspelaren.test.ts).
import { seekTime } from "./sync.ts";

/** What of a <video> the seeks read and set. */
export type SeekVideo = { readonly readyState: number; readonly duration: number; readonly paused: boolean; currentTime: number };

export class Seeks {
  private flying = false;
  private wanted: number | null = null;
  private asked = 0;
  private readonly waiters: ((frame: number) => void)[] = [];
  private over: (() => number) | null = null;
  private readonly fps: () => number;
  constructor(fps: () => number) {
    this.fps = fps;
  }

  /**
   * What the player does when a seek is over (the video's seeked, or none was needed): it says the frame on screen and
   * gives it, and every caller is answered with it. null between two films: the callers then get the frame they asked for.
   */
  attach(over: (() => number) | null): void {
    this.over = over;
  }

  /** A seek in flight: the frame callbacks do not report while it is. */
  inFlight(): boolean {
    return this.flying;
  }
  /** A seek in flight, or a wish waiting for it or for the film to be able to seek. */
  busy(): boolean {
    return this.flying || this.wanted !== null;
  }
  /** The wish not yet sent to the video. */
  wish(): number | null {
    return this.wanted;
  }
  /** Answered with the frame on screen when the seeks in hand are over. */
  done(): Promise<number> {
    return new Promise((resolve) => this.waiters.push(resolve));
  }

  /** A cue: frame f on screen, answered with the frame shown when the seeks in hand are over. */
  cue(video: SeekVideo | null, f: number): Promise<number> {
    const answered = this.done();
    this.to(video, f);
    return answered;
  }

  /**
   * Frame f on screen: "seeking" when the video is told now (its seeked goes to seeked()), "waiting" when the wish waits
   * for the seek in flight or for the film (to() again on loadedmetadata), "there" when the paused film already stands
   * at that time (to the microsecond, as the browser keeps it): nothing is asked, and the seek is over at once.
   * Chrome makes no seek to where a paused film stands and fires no seeked; until 2026-11-30 the player asked anyway (a
   * step at the end of a film, ← on its first frame) and then waited for ever: play and the steps did nothing more.
   */
  to(video: SeekVideo | null, f: number): "seeking" | "waiting" | "there" {
    this.wanted = f;
    this.asked = f;
    if (!video || video.readyState < 1 || this.flying) return "waiting";
    const time = Math.min(seekTime(f, this.fps()), Math.max(0, (video.duration || Infinity) - 0.001));
    this.wanted = null;
    if (video.paused && Math.abs(video.currentTime - time) < 1e-6) {
      this.finish();
      return "there";
    }
    this.flying = true;
    video.currentTime = time;
    return "seeking";
  }

  /** The video says seeked: the wish that waited goes next, or the seeks are over. */
  seeked(video: SeekVideo): void {
    this.flying = false;
    // ("there" is over already, in to(); a wish that must wait for the film again is not kept from those who wait now)
    if (this.wanted === null || this.to(video, this.wanted) === "waiting") this.finish();
  }

  /** Gives up what is in hand: the film failed (no seeked will come), another film came, or the player is gone. Nothing is
   * in flight or waits any more, and every caller is answered with the frame on screen. */
  drop(frame: number): void {
    this.flying = false;
    this.wanted = null;
    this.settle(frame);
  }

  /** The seeks in hand are over: the player says the frame on screen, and every caller is answered with it. */
  private finish(): void {
    this.settle(this.over ? this.over() : this.asked);
  }
  private settle(frame: number): void {
    for (const resolve of this.waiters.splice(0)) resolve(frame);
  }
}
