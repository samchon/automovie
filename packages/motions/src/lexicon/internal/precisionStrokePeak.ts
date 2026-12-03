import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { TrajectoryArmGoalLimb } from "../../compose/internal/TrajectoryArmGoalLimb";

/*
 * Prepare the delivery peak of a stroke's arm: the greatest speed its hand goal
 * travels at over the stroke, read along the whole path the stroke writes for
 * it (the swing, the body's turn and the address together), so the arm's
 * trajectory is admitted against the stroke's own speed (`trajectoryArmGoal`'s
 * `pace`).
 * Parameter duration: The stroke's seconds.
 * Returns: The reader of metres per second, from the stroke's posture, which
 * writes the arm's goal, and the striking arm; zero when the stroke writes no
 * goal for the arm.
 */
export function preparePrecisionStrokePeak(
  duration: number,
): (
  posture: IAutoMovieMotionHumanActionPlan["posture"],
  limb: TrajectoryArmGoalLimb,
) => number {
  const peak: ReturnType<typeof precisionStrokePeak.prepareSample> =
    precisionStrokePeak.prepareSample(duration);
  return (
    posture: IAutoMovieMotionHumanActionPlan["posture"],
    limb: TrajectoryArmGoalLimb,
  ): number =>
    peak((t: number): readonly Point[] => [posture(t).limbs[limb]?.point]);
}

export namespace precisionStrokePeak {
  /*
   * Prepare the sampling of points on the stroke's grid, the same for a single
   * arm and for the two wrist points together.
   * Parameter duration: The stroke's seconds.
   * Returns: The reader of the greatest speed of any point, in metres per
   * second, from the points by time.
   */
  export function prepareSample(
    duration: number,
  ): (points: (t: number) => readonly Point[]) => number {
    const count: number = Math.ceil(duration / STEP);
    const times: number[] = [];
    for (let i: number = 0; i <= count; i++)
      times.push(Math.min(duration, i * STEP));
    return (points: (t: number) => readonly Point[]): number => {
      let fastest: number = 0;
      let last: readonly Point[] = [];
      let before: number = 0;
      for (const time of times) {
        const current: readonly Point[] = points(time);
        if (time > before)
          for (let j: number = 0; j < current.length; ++j) {
            const point: Point = current[j];
            const previous: Point = last[j];
            if (point !== undefined && previous !== undefined)
              fastest = Math.max(
                fastest,
                AutoMovieEngineVector3.length(
                  AutoMovieEngineVector3.subtract(point, previous),
                ) /
                  (time - before),
              );
          }
        last = current;
        before = time;
      }
      return fastest;
    };
  }
}

type Point = IAutoMovieVector3 | undefined;

/*
 * The step a stroke's hand path is read at, seconds: 240 Hz, ten samples per
 * film frame.
 */
const STEP: number = 1 / 240;
