import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerFilm,
  IAutoMovieProductionFrameRate,
} from "@automovie/interface";

import type { IViewerTransportState } from "../internal/playback/IViewerTransportState";
import { disposeViewerTransport } from "../internal/playback/disposeViewerTransport";
import { freezeViewerTransport } from "../internal/playback/freezeViewerTransport";
import { initializeViewerTransport } from "../internal/playback/initializeViewerTransport";
import { pauseViewerTransport } from "../internal/playback/pauseViewerTransport";
import { playViewerTransport } from "../internal/playback/playViewerTransport";
import { readReviewInterval } from "../internal/playback/readReviewInterval";
import { seekViewerTransport } from "../internal/playback/seekViewerTransport";
import { setViewerTransport } from "../internal/playback/setViewerTransport";
import { setViewerTransportInterval } from "../internal/playback/setViewerTransportInterval";
import { setViewerTransportSound } from "../internal/playback/setViewerTransportSound";
import { subscribeViewerTransport } from "../internal/playback/subscribeViewerTransport";
import { tickViewerTransport } from "../internal/playback/tickViewerTransport";

/**
 * Drive playback through a frame producer.
 *
 * The film clock decides every second: the transport keeps its declaration and
 * the instant its cursor held. A second counts as displayed only after the
 * producer placed it. Playback starts its clock after its sound, and a sound
 * source that tells its elapsed time then drives the picture. The exact end of
 * the interval is placed before the clock stops or repeats.
 *
 * ```ts
 * const seconds = useSyncExternalStore(
 *   transport.subscribe,
 *   transport.getSnapshot,
 * ).seconds;
 * ```
 */
export class AutoMovieViewerTransport {
  private readonly state: IViewerTransportState;

  /** Call `listener` after every change, until the returned function is called. */
  public readonly subscribe: (listener: () => void) => () => void = (
    listener: () => void,
  ): (() => void) => subscribeViewerTransport(this.state, listener);

  /** The current snapshot, the same object until something changes. */
  public readonly getSnapshot: () => AutoMovieViewerTransport.ISnapshot =
    (): AutoMovieViewerTransport.ISnapshot => this.state.snapshot;

  /**
   * Start paused at the beginning of the interval.
   *
   * @param options Producer, range, frame rate, clock settings, sound and
   *   wall clock.
   */
  public constructor(options: AutoMovieViewerTransport.IOptions) {
    this.state = initializeViewerTransport(options);
  }

  /** The source's available range; review bounds cannot widen it. */
  public get available(): Readonly<AutoMovieViewerTransport.IRange> {
    return this.state.available;
  }

  /** Last successfully displayed second. */
  public get seconds(): number {
    return this.state.displayed.second;
  }

  /** Whether the clock is running. */
  public get playing(): boolean {
    return this.state.clock.transport.playing;
  }

  /** Last producer, clock or sound refusal. */
  public get error(): string | null {
    return this.state.error;
  }

  /** Closed playback interval inside the available range. */
  public get interval(): AutoMovieViewerTransport.IRange {
    const [start, end] = this.state.clock.transport.interval;
    return { start, end };
  }

  /** Whether playback sounds. */
  public get sound(): boolean {
    return this.state.sound;
  }

  /** Turn the sound on or off, also while playing. */
  public set sound(value: boolean) {
    setViewerTransportSound(this.state, value);
  }

  /** Current speed, transport seconds per wall second. */
  public get speed(): number {
    return this.state.clock.transport.rate;
  }

  /** Set any positive speed, also while playing. The second stays. */
  public set speed(value: number) {
    setViewerTransport(this.state, { rate: value });
  }

  /**
   * Start playback from the current second, or from the interval's start when
   * the second is at its end or outside it.
   *
   * @returns When the clock is anchored, or a later action superseded the
   *   start.
   */
  public play(): Promise<void> {
    return playViewerTransport(this.state);
  }

  /** Stop playback and sound without moving the displayed second. */
  public pause(): void {
    return pauseViewerTransport(this.state);
  }

  /**
   * Stop and place an exact second. A second outside the available range moves
   * to its nearest end.
   *
   * @param seconds The second.
   */
  public seek(seconds: number): void {
    return seekViewerTransport(this.state, seconds);
  }

  /**
   * Place the second due now. Call once per display frame.
   *
   * @returns Whether a new second is displayed on return. A producer that
   *   returns a promise reports through the snapshot instead.
   */
  public tick(): boolean {
    return tickViewerTransport(this.state);
  }

  /**
   * Change the clock's domain, interval, frame grid, rate or mode. A running
   * clock keeps running from the second it reached.
   *
   * @param change Fields to replace.
   */
  public set(change: AutoMovieViewerTransport.IChange): void {
    return setViewerTransport(this.state, change);
  }

  /**
   * Stop, place the start and select an interval whose end follows it.
   *
   * @param start Start second.
   * @param end End second, after the start.
   */
  public setInterval(start: number, end: number): void {
    return setViewerTransportInterval(this.state, start, end);
  }

  /**
   * Hold the clock for a capture and return a once-only release.
   *
   * Freezes nest, and the last release ends the hold. Pass true to every
   * release to resume a clock that played.
   *
   * @returns The release.
   */
  public freeze(): (resume: boolean) => void {
    return freezeViewerTransport(this.state);
  }

  /** Stop for good. A placement still pending is dropped. */
  public dispose(): void {
    return disposeViewerTransport(this.state);
  }
}

/** Companion types of {@link AutoMovieViewerTransport}. */
export namespace AutoMovieViewerTransport {
  /** Review interval and speed selected from an address. */
  export interface IInterval {
    /** First film second included in review. */
    start: number;

    /** End film second, after start and within the available range. */
    end: number;

    /**
     * Film seconds per wall second.
     *
     * @exclusiveMinimum 0
     */
    speed: number;
  }

  /** A closed interval of film seconds. */
  export interface IRange {
    /** First film second in the range. */
    start: number;

    /** End film second. */
    end: number;
  }

  /** Clock settings a caller changes; omitted fields stay. */
  export type IChange = Partial<
    Pick<
      IAutoMovieCompilerFilm.ITransport,
      "clock" | "interval" | "grid" | "rate" | "mode"
    >
  >;

  /** One immutable state of the transport. */
  export interface ISnapshot extends Pick<
    IAutoMovieCompilerFilm.ITransport,
    "clock" | "interval" | "grid" | "rate" | "mode" | "playing"
  > {
    /** Last displayed second. */
    readonly seconds: number;

    /** Limit displayed at a boundary, null for an ordinary second. */
    readonly side: AutoMovieCompilerSide | null;

    /** Last second asked of the producer, displayed once it is placed. */
    readonly wanted: number;

    /** Whether playback sounds. */
    readonly sound: boolean;

    /** Last refusal, or null. */
    readonly error: string | null;

    /**
     * Seeks to another second, restarts and loop wraps so far. Two snapshots
     * with the same count are joined by playback alone.
     */
    readonly jump: number;
  }

  /**
   * Read `start`, `end` and `speed` from the review URL.
   *
   * Omitted bounds use the available range and an omitted speed is real time.
   * Refuse text that is no decimal number, bounds outside the range and what
   * the film clock cannot play.
   *
   * @param params URL search parameters `start`, `end` and `speed`.
   * @param available Available source range, seconds.
   * @returns The selected interval and speed.
   */
  export function readInterval(
    params: URLSearchParams,
    available: Readonly<IRange>,
  ): IInterval {
    return readReviewInterval(params, available);
  }

  /** A synchronized sound source. */
  export interface IAudio {
    /**
     * Start from a transport second at a rate and resolve once sounding.
     *
     * With `loop`, the source starts again at the loop's start each time it
     * reaches the loop's end, until `pause`. A call replaces an earlier sound.
     */
    play(seconds: number, rate: number, loop?: IRange): Promise<void>;

    /** Stop any current or starting sound. */
    pause(): void;

    /**
     * Wall seconds the sound device has played since the last start, negative
     * before it sounds. A source that offers it drives the picture while it
     * sounds.
     */
    elapsed?(): number;

    /** Release any compiler session or cached audio buffers held by the source. */
    dispose?(): void;
  }

  /** Transport settings and collaborators. */
  export interface IOptions {
    /**
     * Display a second, or its left or right limit at a boundary. Throw or
     * reject on failure. While a returned promise is pending no other second
     * is asked for, and the newest one follows.
     */
    place:
      | ((seconds: number, side?: AutoMovieCompilerSide) => void)
      | ((seconds: number, side?: AutoMovieCompilerSide) => Promise<void>);

    /** Available source range, seconds. */
    available: Readonly<IRange>;

    /** Frame rate of the default grid, whose first frame is at zero. */
    frameRate: IAutoMovieProductionFrameRate;

    /** Clock settings to start with; continuous time is a null `grid`. */
    settings?: IChange;

    /** Optional sound source. */
    audio?: IAudio;

    /** Clock in milliseconds; `performance.now` by default. */
    now?(): number;
  }
}
