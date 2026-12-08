import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineSwingTwistRange,
} from "@automovie/engine";
import type {
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieJointRotationFrame,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IHumanFreeCurveFitCorrection } from "./IHumanFreeCurveFitCorrection";
import type { IHumanFreeCurveFitFits } from "./IHumanFreeCurveFitFits";
import type { IHumanPosturePreparationPrepared } from "./IHumanPosturePreparationPrepared";
import type { IPrepareHumanFreeCurvePrepared as IPrepared } from "./IPrepareHumanFreeCurvePrepared";
import type { IPrepareHumanFreeCurveReader } from "./IPrepareHumanFreeCurveReader";
import { prepareHumanFreeCurveFit } from "./prepareHumanFreeCurveFit";
import { prepareHumanFreeCurveKnots as prepareKnots } from "./prepareHumanFreeCurveKnots";
import { prepareHumanFreeCurveSeedAt as prepareSeedAt } from "./prepareHumanFreeCurveSeedAt";

/**
 * Prepare a free-leg curve: the legs' continuation knots solved once, in order,
 * and a pure reader that fits each requested phase from them.
 *
 * Preparation fits the origin, phase zero's cold solve, or the midpoint's when
 * phase zero's is not observable, then the knots from it toward each end placed
 * by AutoKnots (Vitenti et al. 2024, arXiv:2412.13423;
 * `HumanFreeCurveIntervals`), each knot a correction of the one before under
 * the original branch, swivel and rotation gates (`HumanFreeCurveFit`). The
 * legs' swivels at the knots are joined by the minimum-jerk path through them
 * in phase (Flash and Hogan 1985, J. Neurosci. 5(7):1688;
 * `prepareHumanKnotTrajectory` with the knots' phases as its fixed timing): the
 * curve's clock is the flight's ballistic one, so the knots are not retimed. A
 * read finds its knot interval by binary search, seeds the actual target's fit
 * with the trajectory's swivel on the interval's branch, gates it against the knot
 * nearer the origin, and falls back to the ordinary cold fit where the gates
 * fail or no knot reaches. No pose is replayed or interpolated and nothing is
 * stored on a read, so any phase in any order gives the same answer.
 * Parameter body: The curve's canonical body, unchanged while the curve is read.
 * Parameter at: Pure authoring at a phase in [0,1], with fresh records and closed
 * direct-joint/free-world-leg goals only.
 * Parameter duration: The physical duration in seconds, used by the
 * velocity-continuation angular-resolution law.
 * Returns: The reader of a phase with an optional borrowed FK source.
 */
export function prepareHumanFreeCurve(
  body: IAutoMovieMotionHumanBody,
  at: (ratio: number) => IAutoMovieMotionHumanPosture,
  duration: number,
): IPrepareHumanFreeCurveReader {
  // The resolution law falls as 1/duration: an unbounded flight reads 0, and
  // a duration of zero or less takes the law's limit at zero, Infinity. Either
  // leaves the knots unprepared, so every phase takes the ordinary cold fit.
  const tolerance: number =
    duration > 0
      ? AutoMovieEngineMotionSampling.samplePoseVelocityTolerance(
          1e-3,
          duration,
        )
      : Infinity;
  const radians: number = (AutoMovieEngineRomTolerance * Math.PI) / 180;
  const legality: (((joint: IAutoMovieJointPose) => number) | undefined)[] = [];
  for (const bone of body.skeleton.bones) {
    const constraint: IAutoMovieJointConstraint | null =
      AutoMovieEngineKinematics.getConstraint(
        bone.bone,
        bone.constraint ?? null,
      );
    const frame: IAutoMovieJointRotationFrame | undefined =
      AutoMovieEngineSwingTwistRange.of(bone.bone, body.skeleton);
    legality[AutoMovieEngineBoneIndex[bone.bone]] = AutoMovieEngineKinematics.prepareJointRomOvershoot(
        bone.bone,
        constraint,
        constraint === null ||
          constraint.swingTwist === undefined ||
          constraint.swingTwist === null ||
          frame === undefined
          ? undefined
          : AutoMovieEngineSwingTwistRange.prepare(
              bone.bone,
              frame,
              constraint,
            ),
      );
  }
  const { cold, observe, correct }: IHumanFreeCurveFitFits = prepareHumanFreeCurveFit(
    { body, at, tolerance, radians, legality },
  );
  const prepared: IPrepared | undefined =
    tolerance > 0 && tolerance < AutoMovieEngineHingedArmSwivel.STEP
      ? prepareKnots(at, cold, observe, correct)
      : undefined;

  if (prepared === undefined)
    return (ratio: number): IHumanPosturePreparationPrepared => cold(ratio);
  const { pivot, ratios }: IPrepared = prepared;
  const start: number = ratios[0]!;
  const end: number = ratios[ratios.length - 1]!;
  const seed: ReturnType<typeof prepareSeedAt> = prepareSeedAt(prepared);
  return (ratio: number): IHumanPosturePreparationPrepared => {
    if (
      ratio <= 0 ||
      ratio >= 1 ||
      ratio === pivot ||
      ratio < start ||
      ratio > end
    )
      return cold(ratio);
    const corrected: IHumanFreeCurveFitCorrection = correct(ratio, seed(ratio));
    return corrected.kind === "accepted" ? corrected.prepared : cold(ratio);
  };
}
