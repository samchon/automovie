import type { IAutoMovieCompilerFilm } from "@automovie/interface";
import { AutoMovieRenderSceneRenderMode } from "@automovie/render";

import type { AutoMovieViewerAudio } from "../../audio/AutoMovieViewerAudio";
import type { IAutoMovieViewerAudioCue } from "../../audio/IAutoMovieViewerAudioCue";
import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";
import { decodedAudioAssets } from "./decodedAudioAssets";
import { planAudioPlayback } from "./planAudioPlayback";
import { playAudioCues } from "./playAudioCues";
import { renderAudioLoop } from "./renderAudioLoop";
import { snapshotAudioAssets } from "./snapshotAudioAssets";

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
  options?: {
    readonly createOfflineContext?: (
      channels: number,
      length: number,
      sampleRate: number,
    ) => OfflineAudioContext;
  },
): Required<AutoMovieViewerTransport.IAudio> {
  const { context } = request;
  let generation: number = 0;
  let origin: number = 0;
  let started: boolean = false;
  let stop: AutoMovieViewerAudio.Stop | null = null;
  let pending: ICachedLoop<Promise<AudioBuffer>> | null = null;
  let cachedLoop: ICachedLoop | null = null;
  let disposed: boolean = false;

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
      pending = null;
      cachedLoop = null;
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
    let panner: StereoPannerNode | null = null;
    let stopped: boolean = false;
    function cleanup(): void {
      if (stopped) return;
      stopped = true;
      try {
        source.stop();
      } catch {
        // A source that never started or already ended has nothing to stop.
      }
      AutoMovieRenderSceneRenderMode.restoreState([
        (): void => source.disconnect(),
        (): void => panner?.disconnect(),
      ]);
    }
    try {
      if (centerPan) panner = context.createStereoPanner();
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
      AutoMovieRenderSceneRenderMode.restoreState([cleanup], { error });
    }
  }

  async function play(
    seconds: number,
    rate: number,
    range?: AutoMovieViewerTransport.IRange,
  ): Promise<void> {
    pause();
    if (disposed) return;
    const own: number = generation;
    // Keep one revision across resume, offline mixing and delayed starts.
    const loop = range && { start: range.start, end: range.end };
    const { clock, lookahead, schedule } = request;
    const cues = request.cues.map((cue): IAutoMovieViewerAudioCue => ({
      id: cue.id,
      asset: cue.asset,
      digest: cue.digest,
      clock: cue.clock,
      start: cue.start,
      duration: cue.duration,
      offset: cue.offset,
      rate: cue.rate,
      gain: cue.gain,
      pan: cue.pan,
    }));
    const decoded = snapshotAudioAssets({ cues, decoded: request.decoded });
    await context.resume();
    if (own !== generation || disposed) return;
    if (loop !== undefined) {
      if (
        cues.length === 0 &&
        loop.end > loop.start &&
        rate > 0 &&
        seconds >= loop.start &&
        seconds < loop.end
      ) {
        origin = context.currentTime;
        started = true;
        return;
      }
      const direct: INativeLoop | null = nativeLoop(
        cues,
        decoded,
        seconds,
        rate,
        loop,
        clock,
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
      const assets = Object.entries(decoded).map(([name, { buffer, digest }]) =>
        [name, buffer, digest, buffer.duration] as const,
      );
      const matches = (
        item: ICachedLoop<unknown>,
      ): boolean =>
        Object.is(item.start, loop.start) &&
        Object.is(item.end, loop.end) &&
        Object.is(item.rate, rate) &&
        item.clock === clock &&
        item.cues.length === cues.length &&
        item.cues.every((cue, index) => {
          const next = cues[index]!;
          return cue.id === next.id && cue.asset === next.asset &&
            cue.clock === next.clock && cue.digest === next.digest &&
            Object.is(cue.start, next.start) && Object.is(cue.duration, next.duration) &&
            Object.is(cue.offset, next.offset) && Object.is(cue.rate, next.rate) &&
            Object.is(cue.gain, next.gain) && Object.is(cue.pan, next.pan);
        }) &&
        item.assets.length === assets.length &&
        item.assets.every(([name, buffer, digest, duration], index) => {
          const next = assets[index]!;
          return name === next[0] && buffer === next[1] &&
            digest === next[2] && Object.is(duration, next[3]);
        });
      let reading: ICachedLoop;
      if (cachedLoop && matches(cachedLoop)) reading = cachedLoop;
      else {
        let work = pending;
        if (!work || !matches(work)) {
          const findings: AutoMovieViewerAudio.IFinding[] = [];
          work = {
            start: loop.start,
            end: loop.end,
            rate,
            findings,
            cues,
            clock,
            assets,
            buffer: renderAudioLoop({
              decoded, cues, rate, loop, clock,
              sampleRate: context.sampleRate,
              createOfflineContext: options?.createOfflineContext,
              report: (
                items: readonly AutoMovieViewerAudio.IFinding[],
              ): void => {
                for (const item of items) findings.push(item);
              },
            }),
          };
          pending = work;
        }
        try {
          const buffer = await work.buffer;
          if (own !== generation || disposed) return;
          reading = { ...work, buffer };
          cachedLoop = reading;
          } catch (error) {
            if (own !== generation || disposed) return;
            throw error;
        } finally {
          if (pending === work) pending = null;
        }
      }
      if (reading.findings.length > 0) request.report?.(reading.findings);
      if (own !== generation || disposed) return;
      startLoopSource(
        reading.buffer,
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
    const playing: ReturnType<typeof playAudioCues> = playAudioCues({
      ...{ context, decoded, cues },
      at: origin,
      lookahead,
      schedule,
      clock: {
        clock: clock ?? cues[0]!.clock,
        interval: [Math.min(0, seconds), OPEN_ONCE_END],
        second: seconds,
        grid: null,
        rate,
        mode: "once",
        playing: true,
      },
    });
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
        AutoMovieRenderSceneRenderMode.restoreState([pause], { error });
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

interface ICachedLoop<BufferType = AudioBuffer> {
  readonly start: number;
  readonly end: number;
  readonly rate: number;
  readonly cues: readonly IAutoMovieViewerAudioCue[];
  readonly clock: IAutoMovieViewerAudioCue["clock"] | undefined;
  readonly assets: readonly (readonly [string, AudioBuffer, string, number])[];
  readonly buffer: BufferType;
  readonly findings: readonly AutoMovieViewerAudio.IFinding[];
}

interface INativeLoop {
  readonly buffer: AudioBuffer;
  readonly loopStart: number;
  readonly loopEnd: number;
  readonly offset: number;
}

/**
 * Resolve native `AudioBufferSourceNode` loop bounds from the compiler's own
 * `audioStarts` plan when one unity-gain, center-panned cue at real-time speed
 * covers the full loop without gaps or findings.
 */
function nativeLoop(
  cues: readonly IAutoMovieViewerAudioCue[],
  decoded: Readonly<Record<string, AutoMovieViewerAudio.IDecoded>>,
  seconds: number,
  rate: number,
  loop: Readonly<AutoMovieViewerTransport.IRange>,
  clock?: IAutoMovieViewerAudioCue["clock"],
): INativeLoop | null {
  const [firstCue]: readonly IAutoMovieViewerAudioCue[] = cues;
  if (firstCue === undefined || cues.length !== 1 || rate !== 1) return null;
  if (loop.end <= loop.start || seconds < loop.start || seconds >= loop.end)
    return null;
  const clockKind: IAutoMovieViewerAudioCue["clock"] = clock ?? firstCue.clock;
  const assets: IAutoMovieCompilerFilm.IAsset[] = decodedAudioAssets(decoded);
  const planned: ReturnType<typeof planAudioPlayback> = planAudioPlayback({
    cues,
    assets,
    clock: {
      clock: clockKind,
      interval: [loop.start, loop.end],
      second: loop.start,
      grid: null,
      rate: 1,
      mode: "once",
      playing: true,
    },
  });
  if (
    !planned.success ||
    (planned.warnings?.length ?? 0) > 0 ||
    planned.value.length !== 1
  )
    return null;
  const [start]: readonly AutoMovieViewerAudio.IStart[] = planned.value;
  if (
    start === undefined ||
    start.delay !== 0 ||
    start.playbackRate !== 1 ||
    start.gain !== 1 ||
    start.pan !== 0 ||
    start.duration < loop.end - loop.start
  )
    return null;
  // The single unity-gain cue already proved rate=1, delay=0 and duration >= loop span,
  // so any interior start second advances the buffer offset linearly without re-planning.
  const offset: number = start.offset + (seconds - loop.start);
  const entry: AutoMovieViewerAudio.IDecoded | undefined = decoded[start.asset];
  if (entry === undefined) return null;
  return {
    buffer: entry.buffer,
    loopStart: start.offset,
    loopEnd: start.offset + start.duration,
    offset,
  };
}

/** The output latency, which not every browser tells. */
function readLatency(context: AudioContext): number | undefined {
  return context.outputLatency;
}
