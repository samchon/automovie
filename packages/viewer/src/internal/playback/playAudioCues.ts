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
    const sources: AudioBufferSourceNode[] = [];
    const nodes: AudioNode[] = [];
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
      clearPendingTimer();
      for (const source of sources) {
        try {
          source.stop();
        } catch {
          // A source that already ended has nothing to stop.
        }
      }
      AutoMovieRenderSceneRenderMode.restoreState(
        nodes.map(
          (node: AudioNode): (() => void) => (): void => node.disconnect(),
        ),
      );
    }
    function scheduleStart(start: AutoMovieViewerAudio.IStart, deferred: boolean): void {
      const when: number = now + start.delay;
      let startAt: number = when;
      let offset: number = start.offset;
      let duration: number = start.duration;
      if (deferred && context.currentTime > when) {
        const late: number = context.currentTime - when;
        const skipped: number = late * start.playbackRate;
        if (skipped >= duration) return;
        startAt = context.currentTime;
        offset += skipped;
        duration -= skipped;
      }
      const source: AudioBufferSourceNode = context.createBufferSource();
      nodes.push(source);
      source.buffer = decoded[start.asset]!.buffer;
      source.playbackRate.value = start.playbackRate;
      const gain: GainNode = context.createGain();
      nodes.push(gain);
      gain.gain.value = start.gain;
      const panner: StereoPannerNode = context.createStereoPanner();
      nodes.push(panner);
      panner.pan.value = start.pan;
      source.connect(gain).connect(panner).connect(context.destination);
      source.start(startAt, offset, duration);
      sources.push(source);
    }
    try {
      if (lookahead === Infinity || starts.length <= 1) {
        for (const start of starts) scheduleStart(start, false);
        return stop;
      }
      const ordered: readonly AutoMovieViewerAudio.IStart[] = starts
        .map((start: AutoMovieViewerAudio.IStart, index: number) => ({ start, index }))
        .sort((a, b): number =>
          a.start.delay !== b.start.delay
            ? a.start.delay - b.start.delay
            : a.index - b.index,
        )
        .map(({ start }) => start);
      let cursor: number = 0;
      function pump(deferred: boolean): void {
        hasTimer = false;
        timer = null;
        if (stopped) return;
        const referenceNow: number = Math.max(now, context.currentTime);
        const horizon: number = referenceNow + lookahead;
        while (cursor < ordered.length) {
          const entry: AutoMovieViewerAudio.IStart = ordered[cursor]!;
          if (now + entry.delay > horizon) break;
          scheduleStart(entry, deferred);
          ++cursor;
        }
        if (cursor < ordered.length && !stopped) {
          const nextWhen: number = now + ordered[cursor]!.delay;
          const wakeAt: number = nextWhen - lookahead * 0.5;
          const waitMs: number = Math.max(0, (wakeAt - context.currentTime) * 1000);
          hasTimer = true;
          timer = scheduler.set((): void => pump(true), waitMs);
        }
      }
      pump(false);
      return stop;
    } catch (error) {
      return AutoMovieRenderSceneRenderMode.restoreState([stop], { error });
    }
  }
}
