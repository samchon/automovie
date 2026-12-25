import { AutoMovieCompiler } from "@automovie/compiler";

import type { AutoMovieViewerAudio } from "../../audio/AutoMovieViewerAudio";
import type { IAutoMovieViewerAudioCue } from "../../audio/IAutoMovieViewerAudioCue";
import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";
import { playAudioCues } from "./playAudioCues";
import { renderAudioLoop } from "./renderAudioLoop";

/**
 * Finite upper bound for open-ended `"once"` playback, chosen as half of
 * `Number.MAX_VALUE` so `end - start` stays finite in binary64 even when
 * `start < 0`.
 */
const OPEN_ONCE_END: number = Number.MAX_VALUE / 2;

/**
 * Make decoded cues the sound source of a transport.
 *
 * The context's own clock tells the elapsed time, less the output latency, so
 * a picture that follows it shows what is heard. A single unity-gain,
 * center-panned cue at real-time speed loops natively on the device; any other
 * repeated interval is mixed once into a retained buffer that the device
 * repeats, so seeks and pauses do not re-render it.
 */
export function createAudioSource(
  request: AutoMovieViewerAudio.ISourceRequest,
): Required<AutoMovieViewerTransport.IAudio> {
  const { context, decoded, cues } = request;
  let generation: number = 0;
  let origin: number = 0;
  let started: boolean = false;
  let stop: AutoMovieViewerAudio.Stop | null = null;
  let compiler: AutoMovieCompiler | undefined;
  let cachedLoop: ICachedLoop | null = null;
  let disposed: boolean = false;

  function ownCompiler(): AutoMovieCompiler {
    return (compiler ??= new AutoMovieCompiler());
  }

  function pause(): void {
    ++generation;
    started = false;
    const active: AutoMovieViewerAudio.Stop | null = stop;
    stop = null;
    active?.();
  }

  function dispose(): void {
    disposed = true;
    try {
      pause();
    } finally {
      cachedLoop = null;
      const owned: AutoMovieCompiler | undefined = compiler;
      compiler = undefined;
      owned?.close();
    }
  }

  /** Start one looping buffer source, routing through a centered panner when mono so equal-power gain matches `playAudioCues`. */
  function startLoopSource(
    buffer: AudioBuffer,
    loopStart: number,
    loopEnd: number,
    offset: number,
    centerPan: boolean,
  ): void {
    const source: AudioBufferSourceNode = context.createBufferSource();
    const panner: StereoPannerNode | null = centerPan
      ? context.createStereoPanner()
      : null;
    let stopped: boolean = false;
    function cleanup(): void {
      if (stopped) return;
      stopped = true;
      try {
        source.stop();
      } catch {
        // A source that never started or already ended has nothing to stop.
      } finally {
        try {
          source.disconnect();
        } finally {
          panner?.disconnect();
        }
      }
    }
    try {
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = loopStart;
      source.loopEnd = loopEnd;
      if (panner !== null) {
        panner.pan.value = 0;
        source.connect(panner).connect(context.destination);
      } else {
        source.connect(context.destination);
      }
      origin = context.currentTime;
      source.start(origin, offset);
      started = true;
      stop = cleanup;
    } catch (error) {
      cleanup();
      throw error;
    }
  }

  async function play(
    seconds: number,
    rate: number,
    loop?: AutoMovieViewerTransport.IRange,
  ): Promise<void> {
    pause();
    if (disposed) return;
    const own: number = generation;
    await context.resume();
    if (own !== generation || disposed) return;
    if (loop !== undefined) {
      const direct: INativeLoop | null = nativeLoop(
        cues,
        decoded,
        seconds,
        rate,
        loop,
        request.clock,
      );
      if (direct !== null) {
        startLoopSource(
          direct.buffer,
          direct.loopStart,
          direct.loopEnd,
          direct.offset,
          true,
        );
        return;
      }
      let buffer: AudioBuffer;
      if (
        cachedLoop !== null &&
        Object.is(cachedLoop.start, loop.start) &&
        Object.is(cachedLoop.end, loop.end) &&
        Object.is(cachedLoop.rate, rate)
      ) {
        buffer = cachedLoop.buffer;
        if (cachedLoop.findings.length > 0)
          request.report?.(cachedLoop.findings);
        if (own !== generation || disposed) return;
      } else {
        const findings: AutoMovieViewerAudio.IFinding[] = [];
        buffer = await renderAudioLoop({
          ...{ decoded, cues, rate, loop, clock: request.clock },
          sampleRate: context.sampleRate,
          compiler: ownCompiler(),
          report: (items: readonly AutoMovieViewerAudio.IFinding[]): void =>
            void findings.push(...items),
        });
        if (own !== generation || disposed) return;
        cachedLoop = {
          start: loop.start,
          end: loop.end,
          rate,
          buffer,
          findings,
        };
        if (findings.length > 0) request.report?.(findings);
        if (own !== generation || disposed) return;
      }
      startLoopSource(
        buffer,
        0,
        (loop.end - loop.start) / rate,
        (seconds - loop.start) / rate,
        false,
      );
      return;
    }
    origin = context.currentTime;
    if (cues.length === 0) {
      started = true;
      return;
    }
    const playing: ReturnType<typeof playAudioCues> = playAudioCues(
      {
        ...{ context, decoded, cues },
        at: origin,
        clock: {
          clock: request.clock ?? cues[0]!.clock,
          interval: [Math.min(0, seconds), OPEN_ONCE_END],
          second: seconds,
          grid: null,
          rate,
          mode: "once",
          playing: true,
        },
      },
      ownCompiler(),
    );
    stop = playing.value;
    started = true;
    const findings: readonly AutoMovieViewerAudio.IFinding[] = [
      ...(playing.success ? [] : playing.errors),
      ...(playing.warnings ?? []),
    ];
    if (findings.length > 0) {
      try {
        request.report?.(findings);
      } catch (error) {
        pause();
        throw error;
      }
    }
  }

  return {
    play,
    pause,
    dispose,
    elapsed: (): number =>
      !started
        ? -1
        : context.currentTime - (readLatency(context) ?? 0) - origin,
  };
}

interface ICachedLoop {
  readonly start: number;
  readonly end: number;
  readonly rate: number;
  readonly buffer: AudioBuffer;
  readonly findings: readonly AutoMovieViewerAudio.IFinding[];
}

interface INativeLoop {
  readonly buffer: AudioBuffer;
  readonly loopStart: number;
  readonly loopEnd: number;
  readonly offset: number;
}

/**
 * Resolve native `AudioBufferSourceNode` loop bounds when one unity-gain,
 * center-panned cue at real-time speed covers the full loop without gaps.
 */
function nativeLoop(
  cues: readonly IAutoMovieViewerAudioCue[],
  decoded: Readonly<Record<string, AutoMovieViewerAudio.IDecoded>>,
  seconds: number,
  rate: number,
  loop: Readonly<AutoMovieViewerTransport.IRange>,
  clock?: IAutoMovieViewerAudioCue["clock"],
): INativeLoop | null {
  if (cues.length !== 1 || rate !== 1) return null;
  if (
    !Number.isFinite(loop.start) ||
    !Number.isFinite(loop.end) ||
    loop.end <= loop.start ||
    !Number.isFinite(seconds) ||
    seconds < loop.start ||
    seconds >= loop.end
  )
    return null;
  const cue: IAutoMovieViewerAudioCue = cues[0]!;
  if (clock !== undefined && cue.clock !== clock) return null;
  if (cue.rate !== 1 || cue.gain !== 1 || cue.pan !== 0) return null;
  if (
    !Number.isFinite(cue.start) ||
    !Number.isFinite(cue.offset) ||
    (cue.duration !== null && !Number.isFinite(cue.duration))
  )
    return null;
  const entry: AutoMovieViewerAudio.IDecoded | undefined = decoded[cue.asset];
  if (
    entry === undefined ||
    entry.digest !== cue.digest ||
    !Number.isFinite(entry.buffer.duration) ||
    !(entry.buffer.duration > 0)
  )
    return null;
  if (
    cue.offset < 0 ||
    cue.offset > entry.buffer.duration ||
    (cue.duration !== null && cue.duration < 0)
  )
    return null;
  if (cue.start > loop.start) return null;
  const availableEnd: number = cue.start + (entry.buffer.duration - cue.offset);
  const cueEnd: number =
    cue.duration === null
      ? availableEnd
      : Math.min(cue.start + cue.duration, availableEnd);
  if (cueEnd < loop.end) return null;
  return {
    buffer: entry.buffer,
    loopStart: cue.offset + (loop.start - cue.start),
    loopEnd: cue.offset + (loop.end - cue.start),
    offset: cue.offset + (seconds - cue.start),
  };
}

/** The output latency, which not every browser tells. */
function readLatency(context: AudioContext): number | undefined {
  return context.outputLatency;
}
