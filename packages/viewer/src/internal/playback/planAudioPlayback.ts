import type { AutoMovieViewerAudio } from "../../audio/AutoMovieViewerAudio";

/** Plan source starts in wall time for one film instant. */
export function planAudioPlayback(
  request: AutoMovieViewerAudio.IPlanPlaybackRequest,
): AutoMovieViewerAudio.IStart[] {
  const { cues, seconds, rate, lengths } = request;
  if (rate <= 0) throw new Error("Invalid audio playback instant or rate");
  const starts: AutoMovieViewerAudio.IStart[] = [];
  for (const cue of cues) {
    const speed: number = cue.rate ?? 1;
    const offset: number = cue.offsetSeconds ?? 0;
    const length: number | undefined = Object.hasOwn(lengths, cue.asset)
      ? lengths[cue.asset]
      : undefined;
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
