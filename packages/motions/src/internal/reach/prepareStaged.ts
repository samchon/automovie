import { AutoMovieCoreMotionSampling } from "@automovie/core";

/**
 * A strike's channel by the second: its gain of its excursion, minimum-jerk
 * from its onset to the contact.
 */
export function prepareStaged(
  onset: number,
  end: number,
  gain: number,
): (t: number) => number {
  const length: number = Math.max(end - onset, 1e-9);
  const { share } = AutoMovieCoreMotionSampling.prepareMinimumJerk();
  return (t: number): number => gain * share((t - onset) / length);
}
