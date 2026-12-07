import type {
  IAutoMovieMotionHumanCue,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

/** Write ordered section occurrences at authored seconds or along an advancing wave. */
export function createHumanSectionWaveCues(
  wave: IAutoMovieMotionHumanCue.ISectionWave,
): IAutoMovieScheduleCue[] {
  // An untagged wave predates the tag; the type gives each form the other's
  // fields as `never`, so `times` marks the seconds form.
  const metres: boolean = wave.times === undefined;
  let values: readonly number[];
  let origin: number = 0;
  let rate: number = 1;
  if (wave.times !== undefined) values = wave.times;
  else {
    if (wave.start < 0)
      throw new Error("A section wave needs a nonnegative origin second");
    if (wave.speed <= 0)
      throw new Error("A section wave needs a positive speed");
    values = wave.distances;
    origin = wave.start;
    rate = wave.speed;
  }
  if (values.length === 0)
    throw new Error("A section wave needs at least one section");

  const track: IAutoMovieScheduleCue[] = [];
  let previous: number = 0;
  let previousTime: number = origin;
  for (let index: number = 0; index < values.length; ++index) {
    const value: number = values[index]!;
    if (value < 0)
      throw new Error(`Section ${index} needs a nonnegative value`);
    if (value < previous) throw new Error(`Section ${index} is out of order`);

    const t: number = metres ? origin + value / rate : value;
    if (value > previous && t <= previousTime)
      throw new Error(`Section ${index} needs an advancing film second`);

    track.push({ name: "section", time: t });
    previous = value;
    previousTime = t;
  }
  return track;
}
