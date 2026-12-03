import type { IAutoMovieViewerAudioCue } from "./IAutoMovieViewerAudioCue";

/** Owns the Viewer audio planning and Web Audio playback operations. */
export namespace AutoMovieViewerAudio {
  /** Inputs for planning the cue starts audible from a film instant. */
  export interface IPlanPlaybackRequest {
    /** Cues to consider. */
    cues: readonly IAutoMovieViewerAudioCue[];
    /** Film second playback begins at. */
    seconds: number;
    /** Film seconds per wall second; must be positive. */
    rate: number;
    /** Decoded source lengths in seconds, keyed by asset id. */
    lengths: Readonly<Record<string, number>>;
  }

  /** Inputs for starting the cues that sound from a film instant. */
  export interface IPlayCuesRequest {
    /** Web Audio context that owns playback nodes. */
    context: BaseAudioContext;
    /** Decoded buffers keyed by asset id. */
    decoded: Readonly<Record<string, AudioBuffer>>;
    /** Cues to play. */
    cues: readonly IAutoMovieViewerAudioCue[];
    /** Film second playback begins at. */
    seconds: number;
    /** Film seconds per wall second. */
    rate: number;
  }

  /** One source start in the playback plan. */
  export interface IStart {
    /** Source id. */
    asset: string;
    /** Wall seconds from now until it starts. */
    delay: number;
    /** Source seconds it starts from. */
    offset: number;
    /** Wall seconds it sounds. */
    duration: number;
    /** Linear gain. */
    gain: number;
    /** Equal-power pan in [-1, 1]. */
    pan: number;
    /** Source seconds per wall second. */
    playbackRate: number;
  }

  /** Callable operation that stops all sources started by `playCues`. */
  export type IStop = () => void;

  /**
   * Plan the audible cue starts at a film instant and transport rate.
   * Sounding cues begin part-way into their excerpts; later cues are delayed,
   * and ended cues are omitted. Source offsets and playback rates include each
   * cue's own rate. The operation is pure and deterministic.
   *
   * @param request Cues, film instant, transport rate and source lengths.
   * @returns One start per sounding cue, in cue order.
   */
  export function planPlayback(
    request: AutoMovieViewerAudio.IPlanPlaybackRequest,
  ): AutoMovieViewerAudio.IStart[] {
    const { cues, seconds, rate, lengths } = request;
    if (rate <= 0) throw new Error("Invalid audio playback instant or rate");
    const starts: AutoMovieViewerAudio.IStart[] = [];
    for (const cue of cues) {
      const speed: number = cue.rate ?? 1;
      const offset: number = cue.offsetSeconds ?? 0;
      const length: number | undefined = lengths[cue.asset];
      if (length === undefined)
        throw new Error(`Unknown audio asset ${cue.asset}`);
      const duration: number = cue.durationSeconds ?? (length - offset) / speed;
      const elapsed: number = Math.max(0, seconds - cue.seconds);
      if (elapsed >= duration) continue;
      starts.push({
        asset: cue.asset,
        delay: Math.max(0, cue.seconds - seconds) / rate,
        offset: offset + elapsed * speed,
        duration: (duration - elapsed) / rate,
        gain: cue.gain,
        pan: cue.pan ?? 0,
        playbackRate: speed * rate,
      });
    }
    return starts;
  }

  /**
   * Start the planned cues through Web Audio, using one buffer source, gain
   * and equal-power stereo panner per cue. The returned stop operation releases
   * each source once, so a pause, seek or rate change stops and replans.
   *
   * @param request Context, decoded buffers, cues, film instant and rate.
   * @returns A once-only operation that stops and disconnects started sources.
   */
  export function playCues(
    request: AutoMovieViewerAudio.IPlayCuesRequest,
  ): AutoMovieViewerAudio.IStop {
    const { context, decoded, cues, seconds, rate } = request;
    const lengths: Record<string, number> = Object.fromEntries(
      Object.entries(decoded).map(
        ([id, buffer]: [string, AudioBuffer]): [string, number] => [
          id,
          buffer.duration,
        ],
      ),
    );
    const now: number = context.currentTime;
    const sources: AudioBufferSourceNode[] = [];
    for (const start of AutoMovieViewerAudio.planPlayback({
      cues,
      seconds,
      rate,
      lengths,
    })) {
      const source: AudioBufferSourceNode = context.createBufferSource();
      source.buffer = decoded[start.asset]!;
      source.playbackRate.value = start.playbackRate;
      const gain: GainNode = context.createGain();
      gain.gain.value = start.gain;
      const panner: StereoPannerNode = context.createStereoPanner();
      panner.pan.value = start.pan;
      source.connect(gain).connect(panner).connect(context.destination);
      source.start(
        now + start.delay,
        start.offset,
        start.duration * start.playbackRate,
      );
      sources.push(source);
    }
    let stopped: boolean = false;
    return (): void => {
      if (stopped) return;
      stopped = true;
      for (const source of sources) {
        try {
          source.stop();
        } catch {
          // A source that already ended has nothing to stop.
        }
        source.disconnect();
      }
    };
  }
}
