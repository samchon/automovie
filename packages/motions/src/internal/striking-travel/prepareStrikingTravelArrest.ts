import { AutoMovieEngineMotionSampling } from "@automovie/engine";

/** Read the settling travel from its entry velocity to rest, clamped outside the settling interval. */
export function prepareStrikingTravelArrest(
  from: number,
  velocity: number,
  to: number,
  end: number,
): (t: number) => number {
  if (end <= 0) throw new Error("An arrest takes a positive time");
  // The distance the speed would cover over the arrest, and the travel's
  // change.
  const coast: number = velocity * end;
  const change: number = to - from;
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): number => {
    const u: number = Math.min(1, Math.max(0, t / end));
    const h: number = u - 6 * u ** 3 + 8 * u ** 4 - 3 * u ** 5;
    return from + coast * h + change * share(u);
  };
}
