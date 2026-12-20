import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
} from "@automovie/interface";

import { planAudioPlayback } from "../internal/playback/planAudioPlayback";
import { playAudioCues } from "../internal/playback/playAudioCues";
import type { IAutoMovieViewerAudioCue } from "./IAutoMovieViewerAudioCue";

/** Owns the Viewer audio planning and Web Audio playback operations. */
export namespace AutoMovieViewerAudio {
  /** Decoded source lengths and revisions for one transport placement. */
  export interface IPlanPlaybackRequest {
    readonly cues: readonly IAutoMovieViewerAudioCue[];
    readonly clock: IAutoMovieCompilerFilm.ITransport;
    readonly assets: readonly IAutoMovieCompilerFilm.IAsset[];
  }

  /** A decoded buffer and the digest of its source bytes. */
  export interface IDecoded {
    readonly buffer: AudioBuffer;
    readonly digest: string;
  }

  /** The caller owns the context and decoded buffers. */
  export interface IPlayCuesRequest extends Omit<IPlanPlaybackRequest, "assets"> {
    readonly context: BaseAudioContext;
    readonly decoded: Readonly<Record<string, IDecoded>>;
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
   * The returned operation stops and disconnects each started source once.
   *
   * @param request Context, decoded buffers, cues, film instant and rate.
   * @returns The operation that stops the started sources and any authored
   *   findings. If failure left no source to play, the value is null.
   * @throws {Error} When Web Audio fails.
   */
  export function playCues(
    request: AutoMovieViewerAudio.IPlayCuesRequest,
  ): IAutoMovieResult<Stop, IFinding, Stop | null> {
    return playAudioCues(request);
  }
}
