import type {
  IAutoMovieMotionHumanCue,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

/** Place beats and bar beginnings using the authored tempo, count, and meter. */
export function createHumanBeatCues(
  beats: IAutoMovieMotionHumanCue.IBeats,
): IAutoMovieScheduleCue[] {
  const { bpm, count }: IAutoMovieMotionHumanCue.IBeats = beats;
  const start: number = beats.start ?? 0;
  const meter: number = beats.meter ?? 4;
  if (bpm <= 0) throw new Error("A beat track needs a positive tempo");
  if (count <= 0) throw new Error("A beat track's count must be positive");
  if (meter <= 0) throw new Error("A beat track's meter must be positive");
  if (count + Math.ceil(count / meter) > 2 ** 32 - 1)
    throw new Error("A beat track's cue count exceeds array capacity");

  const track: IAutoMovieScheduleCue[] = [];
  for (let i: number = 0; i < count; ++i) {
    const t: number = start + (i * 60) / bpm;
    if (i % meter === 0) track.push({ name: "downbeat", time: t });
    track.push({ name: "beat", time: t });
  }
  return track;
}
