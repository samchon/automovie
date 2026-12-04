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
 * One authoritative review clock for a deterministic film producer: exact
 * seeks, interval playback at a review speed, optional synchronized sound and
 * capture freezes, all through one synchronous `place(seconds)` producer.
 *
 * A placement commits the displayed second only after the producer succeeds, so
 * a failed draw never masquerades as a sought frame. Playback anchors one
 * wall-clock origin (no integrated render deltas), snaps to the frame grid of
 * `fps` and draws the interval's exact end before pausing. Sound starts before
 * the anchor and a generation token cancels a start that a later pause, seek or
 * speed change superseded. The clock source is injectable, so the logic runs in
 * milliseconds without a browser.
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
   * A transport over a producer.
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

  /** Replace the review speed; pauses first, and refuses an unsupported speed. */
  public set speed(value: number) {
    setViewerTransportSpeed(this.state, this, value);
  }

  /**
   * Start playback from the committed second, after the sound starts.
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
   * Advance a running clock to the frame due now; call once per display frame.
   *
   * @returns Whether a new frame was placed.
   */
  public tick(): boolean {
    return tickViewerTransport(this.state, this);
  }

  /**
   * Select a playback interval by placing its start first.
   *
   * @param start Start second.
   * @param end End second, after the start.
   */
  public setInterval(start: number, end: number): void {
    return setViewerTransportInterval(this, start, end);
  }

  /**
   * Pause for a capture and return a once-only release that may resume.
   *
   * @returns The release; `true` resumes a formerly playing clock.
   */
  public freeze(): (resume: boolean) => void {
    return freezeViewerTransport(this);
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
   * Read the review interval and speed a URL requests after the source's
   * available range is known. Missing bounds select that range and speed 1;
   * empty, non-decimal and out-of-range values are refused rather than
   * clamped.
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
    fps: number;

    /** Supported review speeds; 0.25, 0.5 and 1 by default. */
    speeds?: readonly number[];

    /** Optional sound source. */
    audio?: IAudio;

    /** Clock in milliseconds; `performance.now` by default. */
    now?(): number;
  }
}
