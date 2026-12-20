import type { IAutoMovieProductionFrameRate } from "@automovie/interface";

import type { IViewerTransportInitial } from "../internal/playback/IViewerTransportInitial";
import type { IViewerTransportState } from "../internal/playback/IViewerTransportState";
import { freezeViewerTransport } from "../internal/playback/freezeViewerTransport";
import { initializeViewerTransport } from "../internal/playback/initializeViewerTransport";
import { pauseViewerTransport } from "../internal/playback/pauseViewerTransport";
import { playViewerTransport } from "../internal/playback/playViewerTransport";
import { readReviewInterval } from "../internal/playback/readReviewInterval";
import { seekViewerTransport } from "../internal/playback/seekViewerTransport";
import { setViewerTransportInterval } from "../internal/playback/setViewerTransportInterval";
import { setViewerTransportSpeed } from "../internal/playback/setViewerTransportSpeed";
import { tickViewerTransport } from "../internal/playback/tickViewerTransport";

/**
 * Drive review playback through a synchronous frame producer.
 *
 * Commit the displayed second only after placement succeeds. Playback starts
 * its wall clock after sound starts, snaps to the frame grid, and draws the
 * exact interval end before pausing.
 */
export class AutoMovieViewerTransport {
  /** Last successfully displayed second. */
  public seconds: number;

  /** Whether the clock is running. */
  public playing: boolean = false;

  /** Whether playback starts the sound source. */
  public sound: boolean = true;

  /** Last producer or sound refusal. */
  public error: string | null = null;

  /** Closed playback interval inside the available range. */
  public interval: AutoMovieViewerTransport.IRange;

  /** The source's available range; review bounds cannot widen it. */
  public readonly available: Readonly<AutoMovieViewerTransport.IRange>;

  private readonly state: IViewerTransportState;

  /**
   * Start paused at the beginning of the available interval.
   *
   * @param options Producer, range, frame rate, speeds, sound and clock.
   */
  public constructor(options: AutoMovieViewerTransport.IOptions) {
    const initial: IViewerTransportInitial = initializeViewerTransport(options);
    this.state = initial.state;
    this.available = initial.available;
    this.seconds = initial.seconds;
    this.interval = initial.interval;
  }

  /** Current review speed, film seconds per wall second. */
  public get speed(): number {
    return this.state.rate;
  }

  /** Pause before setting a supported review speed. Refuse other speeds. */
  public set speed(value: number) {
    setViewerTransportSpeed(this.state, this, value);
  }

  /**
   * Start playback from the committed second.
   *
   * Resolve after the clock is anchored or a later action supersedes the start.
   *
   * @returns When the clock is anchored, or the start was superseded.
   */
  public play(): Promise<void> {
    return playViewerTransport(this.state, this);
  }

  /** Stop playback and sound without moving the displayed second. */
  public pause(): void {
    return pauseViewerTransport(this.state, this);
  }

  /**
   * Place an exact second inside the available range.
   *
   * @param seconds The second.
   */
  public seek(seconds: number): void {
    return seekViewerTransport(this.state, this, seconds);
  }

  /**
   * Place the frame due now. Call once per display frame.
   *
   * Return true only when a new frame was placed.
   *
   * @returns Whether a new frame was placed.
   */
  public tick(): boolean {
    return tickViewerTransport(this.state, this);
  }

  /**
   * Place the start before selecting an interval whose end follows it.
   *
   * @param start Start second.
   * @param end End second, after the start.
   */
  public setInterval(start: number, end: number): void {
    return setViewerTransportInterval(this.state, this, start, end);
  }

  /**
   * Pause for capture and return a once-only release.
   *
   * Pass true to the release to resume a formerly playing clock.
   *
   * @returns The release; `true` resumes a formerly playing clock.
   */
  public freeze(): (resume: boolean) => void {
    return freezeViewerTransport(this.state, this);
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
    /** Film seconds per wall second. */
    speed: number;
  }

  /** A closed interval of film seconds. */
  export interface IRange {
    /** First film second in the range. */
    start: number;
    /** End film second. */
    end: number;
  }

  /**
   * Read `start`, `end` and `speed` from the review URL.
   *
   * Omitted bounds use the available range and omitted speed uses 1.
   * Supported speeds default to 0.25, 0.5 and 1. Refuse empty, non-decimal or
   * out-of-range values.
   *
   * @param params URL search parameters `start`, `end` and `speed`.
   * @param available Available source range, seconds.
   * @param speeds Supported speeds; 0.25, 0.5 and 1 by default.
   * @returns The selected interval and speed.
   */
  export function readInterval(
    params: URLSearchParams,
    available: Readonly<IRange>,
    speeds: readonly number[] | undefined = undefined,
  ): IInterval {
    return readReviewInterval(params, available, speeds);
  }

  /** A synchronized sound source. */
  export interface IAudio {
    /** Start from a film second at a speed; resolves once sounding. */
    play(seconds: number, rate: number): Promise<void>;

    /** Stop any current sound. */
    pause(): void;
  }

  /** Transport settings and collaborators. */
  export interface IOptions {
    /** The synchronous producer that displays a second; throws on failure. */
    place(seconds: number): void;

    /** Available source range, seconds. */
    available: Readonly<IRange>;

    /** Frame grid of playback, frames per second. */
    frameRate: IAutoMovieProductionFrameRate;

    /** Supported review speeds; 0.25, 0.5 and 1 by default. */
    speeds?: readonly number[];

    /** Optional sound source. */
    audio?: IAudio;

    /** Clock in milliseconds; `performance.now` by default. */
    now?(): number;
  }
}
