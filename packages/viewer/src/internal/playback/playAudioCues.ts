import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieCompilerFilm } from "@automovie/interface";
import { AutoMovieRenderSceneRenderMode } from "@automovie/render";

import type { AutoMovieViewerAudio } from "../../audio/AutoMovieViewerAudio";
import { planAudioPlayback } from "./planAudioPlayback";

/** Start the admitted cue plan through the borrowed audio context. */
export function playAudioCues(
  request: AutoMovieViewerAudio.IPlayCuesRequest,
  sharedCompiler?: AutoMovieCompiler,
): ReturnType<typeof AutoMovieViewerAudio.playCues> {
  const { context, decoded, cues, clock } = request;
  const assets: IAutoMovieCompilerFilm.IAsset[] = Object.entries(decoded).map(
    ([asset, source]): IAutoMovieCompilerFilm.IAsset => ({
      asset,
      digest: source.digest,
      duration: source.buffer.duration,
    }),
  );
  const plan: ReturnType<typeof planAudioPlayback> = planAudioPlayback(
    {
      cues,
      clock,
      assets,
    },
    sharedCompiler,
  );
  if (plan.success) return { ...plan, value: startSources(plan.value) };
  const starts: readonly AutoMovieViewerAudio.IStart[] | null = plan.value;
  return { ...plan, value: starts === null ? null : startSources(starts) };

  /** Schedule admitted sources and return their once-only cleanup. */
  function startSources(
    starts: readonly AutoMovieViewerAudio.IStart[],
  ): AutoMovieViewerAudio.Stop {
    const now: number = request.at ?? context.currentTime;
    const sources: AudioBufferSourceNode[] = [];
    const nodes: AudioNode[] = [];
    let stopped: boolean = false;
    function stop(): void {
      if (stopped) return;
      stopped = true;
      for (const source of sources) {
        try {
          source.stop();
        } catch {
          // A source that already ended has nothing to stop.
        }
      }
      AutoMovieRenderSceneRenderMode.restoreState(
        nodes.map((node: AudioNode): (() => void) => (): void => node.disconnect()),
      );
    }
    try {
      for (const start of starts) {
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
        source.start(now + start.delay, start.offset, start.duration);
        sources.push(source);
      }
      return stop;
    } catch (error) {
      return AutoMovieRenderSceneRenderMode.restoreState([stop], { error });
    }
  }
}
