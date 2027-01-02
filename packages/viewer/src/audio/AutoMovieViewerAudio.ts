import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
} from "@automovie/interface";

import { createAudioSource } from "../internal/playback/createAudioSource";
import { planAudioPlayback } from "../internal/playback/planAudioPlayback";
import { playAudioCues } from "../internal/playback/playAudioCues";
import { snapshotAudioAssets } from "../internal/playback/snapshotAudioAssets";
import type { AutoMovieViewerTransport } from "../transport/AutoMovieViewerTransport";
import type { IAutoMovieViewerAudioCue } from "./IAutoMovieViewerAudioCue";

/** Owns the Viewer audio planning and Web Audio playback operations. */
export namespace AutoMovieViewerAudio {
  /** Decoded source lengths and revisions for one transport placement. */
  export interface IPlanPlaybackRequest {
    readonly cues: readonly IAutoMovieViewerAudioCue[];
    readonly clock: IAutoMovieCompilerFilm.ITransport;
    readonly assets: readonly IAutoMovieCompilerFilm.IAsset[];
  }

  /**
   * A decoded buffer and the digest of its source bytes. Each buffer represents
   * one immutable PCM revision. Supply a new buffer for edited samples, even
   * when the original encoded bytes and digest are unchanged.
   */
  export interface IDecoded {
    readonly buffer: AudioBuffer;
    readonly digest: string;
  }

  /** Deterministic timer hooks for bounded lookahead audio scheduling. */
  export interface IAudioScheduler {
    readonly set: (callback: () => void, delayMs: number) => unknown;
    readonly clear: (handle: unknown) => void;
  }

  /** The caller owns the context and decoded buffers. */
  export interface IPlayCuesRequest extends Omit<
    IPlanPlaybackRequest,
    "assets"
  > {
    readonly context: BaseAudioContext;
    readonly decoded: Readonly<Record<string, IDecoded>>;

    /** Context second the clock's second sounds at, now by default. */
    readonly at?: number;

    /**
     * Optional wall-second lookahead window for bounded live node scheduling.
     * Omit or pass `Infinity` for offline contexts or immediate scheduling.
     */
    readonly lookahead?: number | undefined;

    /**
     * Optional timer hooks used when `lookahead` is finite and positive.
     * Defaults to the host timer functions.
     */
    readonly schedule?: IAudioScheduler | undefined;
  }

  /** Decoded cues that one transport plays, on one clock. */
  export interface ISourceRequest extends Pick<
    IPlayCuesRequest,
    "cues" | "decoded" | "lookahead" | "schedule"
  > {
    /** The playing device, resumed at each start. The caller closes it. */
    readonly context: AudioContext;

    /** Clock domain to play on; defaults to the first cue's clock domain. */
    readonly clock?: IAutoMovieViewerAudioCue["clock"] | undefined;

    /** Hear which cues a start could not play or warned about. */
    readonly report?: ((findings: readonly IFinding[]) => void) | undefined;
  }

  /** Delay is in wall seconds. Offset and duration are in source seconds. */
  export type IStart = IAutoMovieCompilerFilm.IStart;

  /** A transport or per-cue refusal from the compiler. */
  export type IFinding = IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>;

  /** Stops and disconnects each started source at most once. */
  export type Stop = () => void;

  /**
   * Plan source starts in cue order.
   *
   * Omit ended cues and delay later cues. Include each cue's rate in its
   * source offset and playback rate.
   *
   * @param request Cues, film instant, transport rate and source lengths.
   * @returns One start per available sounding cue, in cue order, with a
   *   finding for each missing asset. Failure has no value if no cue can play.
   */
  export function planPlayback(
    request: AutoMovieViewerAudio.IPlanPlaybackRequest,
  ): IAutoMovieResult<IStart[], IFinding, IStart[] | null> {
    return planAudioPlayback(request);
  }

  /**
   * Start the planned cues through Web Audio.
   *
   * Ended cues release their nodes. The returned operation cancels pending
   * starts and stops and disconnects any sources still playing.
   *
   * @param request Context, decoded buffers, cues, film instant and rate.
   * @returns The operation that stops the started sources and any authored
   *   findings. If failure left no source to play, the value is null.
   * @throws {Error} When Web Audio fails.
   */
  export function playCues(
    request: AutoMovieViewerAudio.IPlayCuesRequest,
  ): IAutoMovieResult<Stop, IFinding, Stop | null> {
    return playAudioCues({ ...request, decoded: snapshotAudioAssets(request) });
  }

  /**
   * Make decoded cues a transport's sound source.
   *
   * It plays at any speed and repeats an interval without a gap, and the
   * transport's picture follows what it has sounded.
   *
   * ```ts
   * const transport = new AutoMovieViewerTransport({
   *   ...{ place, available, frameRate },
   *   audio: AutoMovieViewerAudio.createSource({ context, decoded, cues }),
   * });
   * ```
   *
   * @param request Device, decoded buffers and cues.
   * @returns The source to pass as the transport's `audio`.
   */
  export function createSource(
    request: AutoMovieViewerAudio.ISourceRequest,
  ): Required<AutoMovieViewerTransport.IAudio> {
    return createAudioSource(request);
  }
}
