import type { AutoMovieViewerAudio } from "../../audio/AutoMovieViewerAudio";
import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";
import { playAudioCues } from "./playAudioCues";
import { renderAudioLoop } from "./renderAudioLoop";

/**
 * Make decoded cues the sound source of a transport.
 *
 * The context's own clock tells the elapsed time, less the output latency, so
 * a picture that follows it shows what is heard. A repeated interval is mixed
 * into one buffer that the device itself repeats, so no timer schedules a pass
 * and no gap opens between two passes.
 */
export function createAudioSource(
  request: AutoMovieViewerAudio.ISourceRequest,
): Required<AutoMovieViewerTransport.IAudio> {
  const { context, decoded, cues } = request;
  let generation: number = 0;
  let origin: number = 0;
  let stop: AutoMovieViewerAudio.Stop | null = null;

  function pause(): void {
    ++generation;
    stop?.();
    stop = null;
  }

  async function play(
    seconds: number,
    rate: number,
    loop?: AutoMovieViewerTransport.IRange,
  ): Promise<void> {
    pause();
    const own: number = generation;
    await context.resume();
    if (own !== generation) return;
    if (loop !== undefined) {
      const buffer: AudioBuffer = await renderAudioLoop({
        ...{ decoded, cues, rate, loop },
        sampleRate: context.sampleRate,
        report: request.report,
      });
      if (own !== generation) return;
      const source: AudioBufferSourceNode = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = 0;
      source.loopEnd = (loop.end - loop.start) / rate;
      source.connect(context.destination);
      origin = context.currentTime;
      source.start(origin, (seconds - loop.start) / rate);
      stop = (): void => {
        source.stop();
        source.disconnect();
      };
      return;
    }
    // Playback ends with the picture, so the sound needs only its own end.
    const end: number = Math.max(
      seconds,
      ...cues.map(
        ({ start, duration, asset, rate: speed }): number =>
          start +
          (duration ?? (decoded[asset]?.buffer.duration ?? 0) / speed),
      ),
    );
    origin = context.currentTime;
    if (end === seconds) return;
    const playing: ReturnType<typeof playAudioCues> = playAudioCues({
      ...{ context, decoded, cues },
      at: origin,
      clock: {
        clock: cues[0]!.clock,
        interval: [Math.min(0, seconds), end],
        second: seconds,
        grid: null,
        rate,
        mode: "once",
        playing: true,
      },
    });
    if (!playing.success) request.report?.(playing.errors);
    stop = playing.value;
  }

  return {
    play,
    pause,
    elapsed: (): number =>
      context.currentTime - (readLatency(context) ?? 0) - origin,
  };
}

/** The output latency, which not every browser tells. */
function readLatency(context: AudioContext): number | undefined {
  return context.outputLatency;
}
