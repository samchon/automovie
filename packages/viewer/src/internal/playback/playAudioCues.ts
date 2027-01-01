import { AutoMovieRenderSceneRenderMode } from "@automovie/render";

import type { AutoMovieViewerAudio } from "../../audio/AutoMovieViewerAudio";
import { decodedAudioAssets } from "./decodedAudioAssets";
import { planAudioPlayback } from "./planAudioPlayback";

/** Start the admitted cue plan through the borrowed audio context. */
export function playAudioCues(
  request: AutoMovieViewerAudio.IPlayCuesRequest,
): ReturnType<typeof AutoMovieViewerAudio.playCues> {
  const { context, decoded, cues, clock } = request;
  const plan: ReturnType<typeof planAudioPlayback> = planAudioPlayback({
    cues,
    clock,
    assets: decodedAudioAssets(decoded),
  });
  if (plan.success) return { ...plan, value: startSources(plan.value) };
  const starts: readonly AutoMovieViewerAudio.IStart[] | null = plan.value;
  return { ...plan, value: starts === null ? null : startSources(starts) };

  /** Schedule admitted sources and return their once-only cleanup. */
  function startSources(
    starts: readonly AutoMovieViewerAudio.IStart[],
  ): AutoMovieViewerAudio.Stop {
    const now: number = request.at ?? context.currentTime;
    const lookahead: number =
      request.lookahead !== undefined &&
      request.lookahead > 0 &&
      request.lookahead < Infinity
        ? request.lookahead
        : Infinity;
    const scheduler: AutoMovieViewerAudio.IAudioScheduler = request.schedule ?? {
      set: (callback: () => void, delayMs: number): unknown => {
        const handle: ReturnType<typeof setTimeout> = setTimeout(callback, delayMs);
        if (typeof handle === "object" && handle !== null && "unref" in handle)
          (handle as { unref: () => void }).unref();
        return handle;
      },
      clear: (handle: unknown): void => {
        clearTimeout(handle as ReturnType<typeof setTimeout>);
      },
    };
    const sources = new Set<AudioBufferSourceNode>();
    const nodes = new Set<AudioNode>();
    let timer: unknown = null;
    let hasTimer: boolean = false;
    let stopped: boolean = false;
    function clearPendingTimer(): void {
      if (!hasTimer) return;
      hasTimer = false;
      const active: unknown = timer;
      timer = null;
      scheduler.clear(active);
    }
    function stop(): void {
      if (stopped) return;
      stopped = true;
      const live = [...sources];
      const connected = [...nodes];
      sources.clear();
      nodes.clear();
      AutoMovieRenderSceneRenderMode.restoreState([
        clearPendingTimer,
        ...live.map((source) => (): void => {
          try {
            source.stop();
          } catch {
            // A source that already ended has nothing to stop.
          }
        }),
        ...live.map((source) => (): void => { source.onended = null; }),
        ...connected.map((node) => (): void => node.disconnect()),
      ]);
    }
    function scheduleStart(start: AutoMovieViewerAudio.IStart, deferred: boolean, buffer: AudioBuffer): void {
      const when: number = now + start.delay;
      let startAt: number = when;
      let offset: number = start.offset;
      let duration: number = start.duration;
      const current = deferred ? context.currentTime : when;
      if (current > when) {
        const late: number = current - when;
        const skipped: number = late * start.playbackRate;
        if (skipped >= duration) return;
        startAt = current;
        offset += skipped;
        duration -= skipped;
      }
      const source: AudioBufferSourceNode = context.createBufferSource();
      nodes.add(source);
      source.buffer = buffer;
      source.playbackRate.value = start.playbackRate;
      const gain: GainNode = context.createGain();
      nodes.add(gain);
      gain.gain.value = start.gain;
      const panner: StereoPannerNode = context.createStereoPanner();
      nodes.add(panner);
      panner.pan.value = start.pan;
      source.connect(gain).connect(panner).connect(context.destination);
      source.start(startAt, offset, duration);
      sources.add(source);
      // A long transport can stay alive well past the end of a short cue.
      // Retire its graph immediately and leave stop responsible for live cues.
      source.onended = (): void => {
        if (!sources.delete(source)) return;
        nodes.delete(source);
        nodes.delete(gain);
        nodes.delete(panner);
        AutoMovieRenderSceneRenderMode.restoreState([
          (): void => { source.onended = null; },
          (): void => source.disconnect(),
          (): void => gain.disconnect(),
          (): void => panner.disconnect(),
        ]);
      };
    }
    try {
      if (lookahead === Infinity || starts.length === 0) {
        for (const start of starts) scheduleStart(start, false, decoded[start.asset]!.buffer);
        return stop;
      }
      const ordered = starts
        .map((start: AutoMovieViewerAudio.IStart, index: number) => ({ start, index }))
        .sort((a, b): number =>
          a.start.delay !== b.start.delay
            ? a.start.delay - b.start.delay
            : a.index - b.index,
        )
        .map(({ start }) => ({ start, buffer: decoded[start.asset]!.buffer }));
      let cursor: number = 0;
      function pump(deferred: boolean): void {
        hasTimer = false;
        timer = null;
        if (stopped) return;
        const referenceNow: number = Math.max(now, context.currentTime);
        const horizon: number = referenceNow + lookahead;
        while (cursor < ordered.length) {
          const { start: entry, buffer } = ordered[cursor]!;
          if (now + entry.delay > horizon) break;
          scheduleStart(entry, deferred, buffer);
          ++cursor;
        }
        if (cursor < ordered.length && !stopped) {
          const nextWhen: number = now + ordered[cursor]!.start.delay;
          const wakeAt: number = nextWhen - lookahead * 0.5;
          const waitMs: number = Math.max(0, (wakeAt - context.currentTime) * 1000);
          timer = scheduler.set((): void => {
            try {
              pump(true);
            } catch (error) {
              AutoMovieRenderSceneRenderMode.restoreState([stop], { error });
            }
          }, waitMs);
          hasTimer = true;
        }
      }
      pump(false);
      return stop;
    } catch (error) {
      return AutoMovieRenderSceneRenderMode.restoreState([stop], { error });
    }
  }
}
