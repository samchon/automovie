import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import type { IInspectorPlayheadState } from "../internal/playhead/IInspectorPlayheadState";
import { advanceInspectorPlayhead } from "../internal/playhead/advanceInspectorPlayhead";
import { initializeInspectorPlayhead } from "../internal/playhead/initializeInspectorPlayhead";
import { pauseInspectorPlayhead } from "../internal/playhead/pauseInspectorPlayhead";
import { playInspectorPlayhead } from "../internal/playhead/playInspectorPlayhead";
import { seekInspectorPlayhead } from "../internal/playhead/seekInspectorPlayhead";
import { setInspectorPlayhead } from "../internal/playhead/setInspectorPlayhead";
import { setInspectorPlayheadDuration } from "../internal/playhead/setInspectorPlayheadDuration";
import { subscribeInspectorPlayhead } from "../internal/playhead/subscribeInspectorPlayhead";

/**
 * The inspector's playhead: the second shown, the subject's duration, whether
 * it plays and how, kept outside React.
 *
 * It runs on the same film clock as `AutoMovieViewerTransport`, for a host that
 * draws the shown second itself. The render loop advances it and reads it
 * directly every frame. The time readout reads its snapshot through
 * `useSyncExternalStore` with `subscribe` and `getSnapshot`, and the time panel
 * only whether it plays, so a playing frame re-renders the readout alone and a
 * start or stop also the panel's play button. A snapshot is replaced, never
 * changed, so its identity tells a reader whether anything moved. Seconds stay
 * within `[0, durationSeconds]`.
 *
 * The rate scales how fast the preview plays and is not part of the request: it
 * changes no picture, and the capture grammar's `rate` key, stills per second,
 * is a different quantity.
 *
 * ```ts
 * const seconds = useSyncExternalStore(
 *   playhead.subscribe,
 *   playhead.getSnapshot,
 * ).seconds;
 * ```
 */
export class AutoMovieViewerInspectorPlayhead {
  private readonly state: IInspectorPlayheadState = initializeInspectorPlayhead();

  /** Call `listener` after every change, until the returned function is called. */
  public readonly subscribe: (listener: () => void) => () => void = (
    listener: () => void,
  ): (() => void) => {
    return subscribeInspectorPlayhead(this.state, listener);
  };

  /** The current snapshot, the same object until something changes. */
  public readonly getSnapshot: () => AutoMovieViewerInspectorPlayhead.ISnapshot =
    (): AutoMovieViewerInspectorPlayhead.ISnapshot => this.state.snapshot;

  /**
   * The second the clock itself stands on. While a frame grid holds the shown
   * second, playback has already moved past it.
   */
  public get cursor(): number {
    return this.state.clock.transport.second;
  }

  /**
   * Set the subject's duration when an instance is ready, keeping the second
   * and the played interval within it.
   *
   * It throws for a duration that is not positive.
   */
  public setDuration(durationSeconds: number): void {
    return setInspectorPlayheadDuration(this.state, durationSeconds);
  }

  /**
   * Start playing; from the end of the played interval or outside it, play
   * starts at the interval's start, which counts as a jump.
   */
  public play(): void {
    return playInspectorPlayhead(this.state);
  }

  /** Stop playing on the second shown. */
  public pause(): void {
    return pauseInspectorPlayhead(this.state);
  }

  /**
   * Show the nearest second of the subject; playing continues from it, inside
   * the played interval. Moving to another second counts as a jump.
   */
  public seek(seconds: number): void {
    return seekInspectorPlayhead(this.state, seconds);
  }

  /**
   * Play `rate` subject seconds per wall second. It throws for a rate that is
   * not positive.
   */
  public setRate(rate: number): void {
    return setInspectorPlayhead(this.state, { rate });
  }

  /**
   * Change the played interval, the frame grid, the rate or the mode, also
   * while playing. It throws for a change the film clock cannot play and then
   * keeps the clock as it was.
   */
  public set(change: AutoMovieViewerInspectorPlayhead.IChange): void {
    return setInspectorPlayhead(this.state, change);
  }

  /**
   * Move a playing playhead by `wallSeconds` of wall time times the rate,
   * stopping at the interval's end or starting it again. A paused playhead does
   * not move.
   */
  public advance(wallSeconds: number): void {
    return advanceInspectorPlayhead(this.state, wallSeconds);
  }

}

/** The playhead's state snapshot. */
export namespace AutoMovieViewerInspectorPlayhead {
  /** Clock settings a caller changes; omitted fields stay. */
  export type IChange = Partial<
    Pick<
      IAutoMovieCompilerFilm.ITransport,
      "interval" | "grid" | "rate" | "mode"
    >
  >;

  /** One immutable state of the playhead. */
  export interface ISnapshot {
    /** The second shown, subject seconds. */
    seconds: number;

    /** The subject's duration in seconds, zero until an instance is ready. */
    durationSeconds: number;

    /** Whether the loop advances the playhead. */
    playing: boolean;

    /** First and last subject second played. */
    interval: IAutoMovieCompilerFilm.ITransport["interval"];

    /** Frames shown while playing, or null for every instant between them. */
    grid: IAutoMovieCompilerFilm.IGrid | null;

    /**
     * Subject seconds played per wall second, positive.
     *
     * @exclusiveMinimum 0
     */
    rate: number;

    /** Whether the interval plays once or starts again at its end. */
    mode: IAutoMovieCompilerFilm.ITransport["mode"];

    /**
     * Number of seeks to another second, restarts and advances past the end of a
     * repeated interval so far, each advance once however often it repeats. Two
     * snapshots with the same count are joined by playback alone.
     */
    jump: number;
  }
}
