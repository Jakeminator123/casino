// The seeks of one film shown frame by frame (components/player/FilmPlayer.tsx): one seek in flight at a time, the
// newest wish waiting for it, and the promises of the callers (a cue, a step, a play) answered when the seeks are over.
// Pure: no React, no DOM; a test gives its own video.
import { seekTime } from "./sync.ts";

/** What of a <video> the seeks read and set. */
export type SeekVideo = { readonly readyState: number; readonly duration: number; readonly paused: boolean; currentTime: number };

export class Seeks {
  private flying = false;
  private wanted: number | null = null;
  private readonly waiters: ((frame: number) => void)[] = [];
  private readonly fps: () => number;
  constructor(fps: () => number) {
    this.fps = fps;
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

  /**
   * Frame f on screen: "seeking" when the video is told now (its seeked goes to seeked()), "waiting" when the wish waits
   * for the seek in flight or for the film (to() again on loadedmetadata), "there" when the paused film already stands
   * at that time (to the microsecond, as the browser keeps it): nothing is asked, and the caller ends the seek itself.
   * Chrome makes no seek to where a paused film stands and fires no seeked; until 2026-11-30 the player asked anyway (a
   * step at the end of a film, ← on its first frame) and then waited for ever: play and the steps did nothing more.
   */
  to(video: SeekVideo | null, f: number): "seeking" | "waiting" | "there" {
    this.wanted = f;
    if (!video || video.readyState < 1 || this.flying) return "waiting";
    const time = Math.min(seekTime(f, this.fps()), Math.max(0, (video.duration || Infinity) - 0.001));
    this.wanted = null;
    if (video.paused && Math.abs(video.currentTime - time) < 1e-6) return "there";
    this.flying = true;
    video.currentTime = time;
    return "seeking";
  }

  /** The video says seeked: "seeking" when the wish that waited went next, "over" when the seeks are over. */
  seeked(video: SeekVideo): "seeking" | "over" {
    this.flying = false;
    if (this.wanted === null) return "over";
    return this.to(video, this.wanted) === "seeking" ? "seeking" : "over";
  }

  /** Answers every caller with the frame on screen. */
  settle(frame: number): void {
    for (const resolve of this.waiters.splice(0)) resolve(frame);
  }

  /**
   * Gives up what is in hand: the film failed (no seeked will come), another film came, or the player is gone. Nothing is
   * in flight or waits any more, and every caller is answered with the frame on screen.
   */
  drop(frame: number): void {
    this.flying = false;
    this.wanted = null;
    this.settle(frame);
  }
}
