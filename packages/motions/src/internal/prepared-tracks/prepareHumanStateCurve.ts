import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionProfile,
} from "@automovie/interface";

/**
 * A width-1 curve through a plan's exact value, rate and acceleration at
 * seconds, each segment the quintic Hermite its two states fix (Biagiotti and
 * Melchiorri 2008, "Trajectory Planning for Automatic Machines and Robots",
 * section 2.1.4). A segment leaves with the state the plan has just after its
 * first second, since a release or a launch changes its rate there.
 */
export function prepareHumanStateCurve(
  plan: IAutoMovieMotionProfile.IPlan,
): (times: readonly number[]) => IAutoMovieMotionHumanPreparedCurve {
  return (times: readonly number[]): IAutoMovieMotionHumanPreparedCurve => ({
    times,
    width: 1,
    degree: 5,
    coefficients: times
      .slice(0, -1)
      .flatMap((start: number, i: number): number[] => {
        const end: number = times[i + 1]!;
        const h: number = end - start;
        const a: IAutoMovieMotionProfile.IState = plan.at(
          start + Math.max(1, Math.abs(start)) * Number.EPSILON,
        );
        const b: IAutoMovieMotionProfile.IState = plan.at(end);
        const d: number = b.value - a.value;
        return [
          a.value,
          a.rate,
          a.acceleration / 2,
          (20 * d -
            (8 * b.rate + 12 * a.rate) * h -
            (3 * a.acceleration - b.acceleration) * h * h) /
            (2 * h ** 3),
          (-30 * d +
            (14 * b.rate + 16 * a.rate) * h +
            (3 * a.acceleration - 2 * b.acceleration) * h * h) /
            (2 * h ** 4),
          (12 * d -
            6 * (b.rate + a.rate) * h -
            (a.acceleration - b.acceleration) * h * h) /
            (2 * h ** 5),
        ];
      }),
  });
}
