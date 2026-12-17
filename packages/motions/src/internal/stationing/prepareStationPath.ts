import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IPrepareHumanSampledTrajectoryKnot as IKnot } from "../posture-curves/IPrepareHumanSampledTrajectoryKnot";
import { prepareHumanKnotTrajectoryFixed } from "../posture-curves/prepareHumanKnotTrajectoryFixed";
import { HUMAN_SAMPLED_GAP } from "../posture-curves/sampling/HUMAN_SAMPLED_GAP";
import type { prepareStationSweep } from "./prepareStationSweep";

/**
 * Hold the displayed solution in joint space. Every inserted point can
 * change the minimum-jerk derivatives throughout this contact interval.
 * Recheck every changed segment and reuse an unchanged polynomial's proof.
 */
export function prepareStationPath(
  bones: readonly AutoMovieHumanoidBone[],
  initial: readonly IKnot[],
  stations: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
  sweep: ReturnType<typeof prepareStationSweep>,
  miss: (pose: IAutoMovieResolvedBones) => number,
  violates: (posture: IAutoMovieMotionHumanPosture) => boolean,
  repair: (
    time: number,
    posture: IAutoMovieMotionHumanPosture,
  ) => IKnot | undefined,
): ((weight: number, time: number) => IAutoMovieMotionHumanPosture) | number {
  let points: readonly IKnot[] = initial;
  const proved = new Map<number, { end: number; coefficients: readonly (readonly number[])[] }>();
  for (;;) {
    const curve = prepareHumanKnotTrajectoryFixed(
      points.map(({ time }) => time),
      points.map(({ position }) => position),
    );
    const read = playback(bones, curve.position);
    const additions: IKnot[] = [];
    // A fresh IK solution can pick a different branch a few microseconds
    // from an accepted knot. First try the chord of the two neighbouring
    // joint solutions. Its displacement vanishes as the gap closes. The
    // new quintic still has to pass the same interval and surface checks.
    function insert(
      i: number,
      time: number,
      current: IAutoMovieMotionHumanPosture,
    ): IKnot | undefined {
      const left = points[i]!;
      const right = points[i + 1]!;
      const ratio: number = (time - left.time) / (right.time - left.time);
      const position = left.position.map(
        (x, j) => x + (right.position[j]! - x) * ratio,
      );
      const candidate = playback(bones, () => position)(0, time);
      return violates(candidate) ? repair(time, current) : { time, position };
    }
    // A single failed station changes the fitted derivatives throughout
    // the run. Find inexpensive counterexamples together before spending
    // any work on certificates that the next fit would invalidate.
    for (let i: number = 1; i < points.length; ++i) {
      const start: number = points[i - 1]!.time;
      const end: number = points[i]!.time;
      const time: number = (start + end) / 2;
      const posture = read(0, time);
      if (!violates(posture)) continue;
      if (time - start <= HUMAN_SAMPLED_GAP || end - time <= HUMAN_SAMPLED_GAP)
        return time;
      const added = insert(i - 1, time, posture);
      if (added === undefined) return time;
      additions.push(added);
    }
    if (additions.length !== 0) {
      points = [...points, ...additions].sort((a, b) => a.time - b.time);
      continue;
    }
    for (const [i, segment] of curve.quintics!.entries()) {
      const start: number = points[i]!.time;
      const end: number = points[i + 1]!.time;
      const prior = proved.get(start);
      if (prior?.end === end && segment.coefficients.every((row, j) =>
        row.every((v, k) => Object.is(v, prior.coefficients[j]![k])))) continue;
      const failed = sweep(
        start,
        end,
        segment,
        stations,
        (t) => read(0, t),
        miss,
      );
      if (failed === undefined) {
        proved.set(start, { end, coefficients: segment.coefficients });
        continue;
      }
      const { time } = failed;
      if (
        failed.uncertain ||
        time - start <= HUMAN_SAMPLED_GAP ||
        end - time <= HUMAN_SAMPLED_GAP
      )
        return time;
      const added = insert(i, time, read(0, time));
      if (added === undefined) return time;
      additions.push(added);
    }
    if (additions.length === 0) return read;
    points = [...points, ...additions].sort((a, b) => a.time - b.time);
  }
}

/** Keep only the polynomial reader and joint layout alive for playback. */
function playback(
  bones: readonly AutoMovieHumanoidBone[],
  position: (time: number) => number[],
): (weight: number, time: number) => IAutoMovieMotionHumanPosture {
  return (_weight: number, time: number): IAutoMovieMotionHumanPosture => {
    const values: number[] = position(time);
    const joints: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const [index, bone] of bones.entries()) {
      const at: number = 6 + 3 * index;
      joints[bone] = [values[at]!, values[at + 1]!, values[at + 2]!];
    }
    return {
      root: { x: values[0]!, y: values[1]!, z: values[2]! },
      yaw: values[3]!,
      pitch: values[4]!,
      roll: values[5]!,
      joints,
      limbs: {},
    };
  };
}
