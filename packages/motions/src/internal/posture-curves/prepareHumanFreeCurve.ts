import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineSwingTwistRange,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieJointRotationFrame,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import type { IHumanFreeCurveFitAnchor } from "./IHumanFreeCurveFitAnchor";
import type { IHumanFreeCurveFitCorrection } from "./IHumanFreeCurveFitCorrection";
import type { IHumanFreeCurveFitFits } from "./IHumanFreeCurveFitFits";
import type { IHumanFreeCurveIntervalsKnot } from "./IHumanFreeCurveIntervalsKnot";
import type { IHumanPosturePreparationPrepared } from "../../posture/internal/IHumanPosturePreparationPrepared";
import type { IPrepareHumanFreeCurveReader } from "./IPrepareHumanFreeCurveReader";
import type { IPrepareHumanKnotTrajectoryTrajectory } from "./IPrepareHumanKnotTrajectoryTrajectory";
import { humanPostureRawEligible } from "../../posture/internal/humanPostureRawEligible";
import { prepareHumanFreeCurveFit } from "./prepareHumanFreeCurveFit";
import { prepareHumanFreeCurveIntervals } from "./prepareHumanFreeCurveIntervals";
import { prepareHumanKnotTrajectory } from "./prepareHumanKnotTrajectory";

/*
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
  const seed = prepareSeedAt(prepared);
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

/*
 * A curve's prepared knots and the swivel trajectory through them.
 */
interface IPrepared {
  /*
   * The origin's phase, 0 or 0.5.
   */
  pivot: number;

  /*
   * Each knot's ratio, ascending, the origin among them.
   */
  ratios: readonly number[];

  /*
   * Each knot's anchor.
   */
  anchors: readonly IHumanFreeCurveFitAnchor[];

  /*
   * The legs whose swivels are traced, in the trajectory's coordinate order.
   */
  limbs: readonly AutoMovieHumanLimb[];

  /*
   * Each knot's unwrapped swivels less its own, degrees: the whole turns the
   * trajectory adds to each leg's swivel there.
   */
  turns: readonly (readonly number[])[];

  /*
   * The minimum-jerk trajectory of the unwrapped swivels in phase.
   */
  trajectory: IPrepareHumanKnotTrajectoryTrajectory;
}

/*
 * The origin and the knots toward each end, solved with the native FK source,
 * and the swivel trajectory through them; none where no origin is observable.
 */
function prepareKnots(
  at: (ratio: number) => IAutoMovieMotionHumanPosture,
  cold: IHumanFreeCurveFitFits["cold"],
  observe: IHumanFreeCurveFitFits["observe"],
  correct: IHumanFreeCurveFitFits["correct"],
): IPrepared | undefined {
  const initial: IAutoMovieMotionHumanPosture = at(0);
  if (
    initial.rotation !== undefined ||
    !humanPostureRawEligible(initial) ||
    Object.keys(initial.limbs).length === 0
  )
    return undefined;
  let pivot: number = 0;
  let origin: IHumanFreeCurveFitAnchor | undefined = observe(
    cold(0, initial),
    initial,
  );
  if (origin === undefined) {
    const raw: IAutoMovieMotionHumanPosture = at(0.5);
    origin = observe(cold(0.5, raw), raw);
    pivot = 0.5;
  }
  if (origin === undefined) return undefined;
  const intervals = prepareHumanFreeCurveIntervals({ at, correct });
  function chain(end: number): IHumanFreeCurveIntervalsKnot[] {
    return intervals({
      start: pivot,
      end,
      origin: origin!,
    });
  }
  const knots: IHumanFreeCurveIntervalsKnot[] = [
    ...(pivot > 0 ? chain(0).reverse() : []),
    { ratio: pivot, anchor: origin },
    ...chain(1),
  ];

  // Every knot fits the origin's legs on the origin's branches (the gates
  // require it), so each leg's swivel is one coordinate of the trajectory,
  // unwrapped along the knots, each step its shortest turn.
  const limbs: AutoMovieHumanLimb[] = (
    Object.entries(origin.seeds) as [
      AutoMovieHumanLimb,
      IAutoMovieSwivelSeed | null | undefined,
    ][]
  )
    .filter(
      ([, seed]: [
        AutoMovieHumanLimb,
        IAutoMovieSwivelSeed | null | undefined,
      ]): boolean => seed !== null && seed !== undefined,
    )
    .map(
      ([limb]: [
        AutoMovieHumanLimb,
        IAutoMovieSwivelSeed | null | undefined,
      ]): AutoMovieHumanLimb => limb,
    );
  const swivels: number[][] = knots.map((knot): number[] =>
    limbs.map((limb): number => knot.anchor.seeds[limb]!.swivel),
  );
  const unwrapped: readonly number[][] = swivels.reduce(
    (rows: readonly number[][], row: number[]): readonly number[][] => {
      const before: number[] | undefined = rows.at(-1);
      return [
        ...rows,
        row.map((swivel: number, c: number): number => {
          if (before === undefined) return swivel;
          const turn: number = swivel - before[c]!;
          return before[c]! + turn - 360 * Math.round(turn / 360);
        }),
      ];
    },
    [],
  );
  return {
    pivot,
    ratios: knots.map(
      (knot: IHumanFreeCurveIntervalsKnot): number => knot.ratio,
    ),
    anchors: knots.map(
      (knot: IHumanFreeCurveIntervalsKnot): IHumanFreeCurveFitAnchor =>
        knot.anchor,
    ),
    limbs,
    turns: unwrapped.map((values: number[], k: number): number[] =>
      values.map(
        (v: number, c: number): number => v - swivels[k]![c]!,
      ),
    ),
    trajectory: prepareHumanKnotTrajectory(
      unwrapped.map(
        (position: number[]): { position: number[]; dwell: number } => ({
          position,
          dwell: 0,
        }),
      ),
      {
        kind: "fixed",
        times: knots.map(
          (knot: IHumanFreeCurveIntervalsKnot): number => knot.ratio,
        ),
      },
    ),
  };
}

/*
 * The prior a phase inside the knots is corrected from: the knot nearer the
 * origin of the phase's knot interval, its legs' swivels moved to the trajectory's
 * at the phase, in that knot's own turn.
 */
function prepareSeedAt({
  pivot,
  ratios,
  anchors,
  limbs,
  turns,
  trajectory,
}: IPrepared): (ratio: number) => IHumanFreeCurveFitAnchor {
  const find = AutoMovieEngineKeyframeSearch.prepareSegment(
    ratios.length,
    (index: number): number => ratios[index]!,
    "next",
  );
  const knots = anchors.map((anchor: IHumanFreeCurveFitAnchor, k: number) => ({
    anchor,
    legs: limbs.map((limb: AutoMovieHumanLimb, c: number) => ({
      limb,
      seed: anchor.seeds[limb]!,
      turn: turns[k]![c]!,
    })),
  }));
  return (ratio: number): IHumanFreeCurveFitAnchor => {
    const low: number = find(ratio);
    const { anchor, legs } = knots[ratio > pivot ? low : low + 1]!;
    const swivels: number[] = trajectory.position(ratio);
    const seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"] = {
      ...anchor.seeds,
    };
    legs.forEach(({ limb, seed, turn }, c: number): void => {
      seeds[limb] = { ...seed, swivel: swivels[c]! - turn };
    });
    return { seeds, rotations: anchor.rotations };
  };
}
