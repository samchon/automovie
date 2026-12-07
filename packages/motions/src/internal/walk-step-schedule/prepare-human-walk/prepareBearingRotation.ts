import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineQuaternion,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_STEP } from "../../arm-trajectory/HUMAN_ARM_TRAJECTORY_STEP";
import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { humanPostureHeadingAngles } from "../../body-kinematics/humanPostureHeadingAngles";
import { WALK_REACH_TWIST } from "../../locomotion/WALK_REACH_TWIST";
import { walkReachTurn } from "../../locomotion/walkReachTurn";
import { prepareHumanAdaptiveKnots } from "../../posture-curves/prepareHumanAdaptiveKnots";
import { prepareReadPreparedRotation } from "../../prepared-track-sampling/prepareReadPreparedRotation";
import { prepareHumanCurve } from "../../prepared-tracks/prepareHumanCurve";
import type { IHumanWalkPlan } from "../../walk-footprints/IHumanWalkPlan";
import type { IHumanWalkPrint } from "../../walk-footprints/IHumanWalkPrint";
import type { IHumanWalkStep } from "../../walk-footprints/IHumanWalkStep";

/**
 * A stance holds the print's heading while it bears on the same heel or toe.
 * Let the shared hip-twist bands hold the pelvis until the old print releases,
 * without asking for the toe pivot of a gait that actually turns its stance.
 */
export function prepareBearingRotation(
  plan: IHumanWalkPlan,
  rotation: IAutoMovieMotionHumanPreparedRoot["rotation"],
  start: number,
): IAutoMovieMotionHumanPreparedRoot["rotation"] {
  // A foot and pelvis that all face within one biomechanical band never
  // need a heading correction. Leave their prepared rotation intact.
  const facing: readonly number[] = [
    ...plan.entered.map(({ yaw }: IHumanWalkPrint): number => yaw),
    ...plan.steps.flatMap(({ yaw, heading }: IHumanWalkStep): number[] => [
      yaw, heading,
    ]),
  ];
  const read: ReturnType<typeof prepareReadPreparedRotation> =
    prepareReadPreparedRotation(rotation);
  const entered: number = humanPostureHeadingAngles(read(start)).yaw;
  const low: number = Math.min(entered, ...facing);
  const high: number = Math.max(entered, ...facing);
  if (high - low <= WALK_REACH_TWIST) return rotation;

  function prepareFoot(
    side: AutoMovieHumanSide,
  ): (t: number) => IAutoMovieMotionHumanWalkFoot.IScheduled {
    const own: readonly IHumanWalkStep[] = plan.steps.filter(
      (step: IHumanWalkStep): boolean => step.side === side,
    );
    const prints: readonly IHumanWalkPrint[] = [
      plan.entered.find((print: IHumanWalkPrint): boolean => print.side === side)!,
      ...own,
    ];
    const foot: readonly IAutoMovieMotionHumanWalkFoot.IScheduled[] = prints.map(
      ({ ankle, yaw, rotation }: IHumanWalkPrint): IAutoMovieMotionHumanWalkFoot.IScheduled => ({
        placement: {
          ankle,
          rotation: rotation ?? humanPostureHeading({ yaw, pitch: 0, roll: 0 }),
        },
        toes: 0,
      }),
    );
    const next: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        own.length,
        (i: number): number => own[i]!.lands,
      );
    return (t: number): IAutoMovieMotionHumanWalkFoot.IScheduled => {
      const i: number = next(t);
      const step: IHumanWalkStep | undefined = own[i];
      if (step === undefined || t < step.lifts) return foot[i]!;
      const u: number = (t - step.lifts) / (step.lands - step.lifts);
      return {
        ...foot[u < 0.5 ? i : i + 1]!,
        swing: { u, off: step.lifts, on: step.lands },
      };
    };
  }
  const left: ReturnType<typeof prepareFoot> = prepareFoot("left");
  const right: ReturnType<typeof prepareFoot> = prepareFoot("right");
  const end: number = rotation.times.at(-1)!;
  const knots: ReturnType<typeof prepareHumanAdaptiveKnots> =
    prepareHumanAdaptiveKnots({
      start,
      end,
      requiredTimes: [
        ...rotation.times,
        ...plan.steps.flatMap(({ lifts, lands }: IHumanWalkStep): number[] => [
          start + lifts, start + lands,
        ]),
      ],
      finest: HUMAN_ARM_TRAJECTORY_STEP,
      tolerance: {
        kind: "absolute",
        absolute: AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE,
      },
      evaluate: (t: number): readonly number[] => {
        if (t === start || t === end) return [0];
        const { yaw }: ReturnType<typeof humanPostureHeadingAngles> =
          humanPostureHeadingAngles(read(t));
        const local: number = t - start;
        return [walkReachTurn(yaw, { left: left(local), right: right(local) }).yaw - yaw];
      },
    });
  return prepareHumanCurve({
    type: "rotation",
    keys: knots.times.map(
      (time: number, i: number): AutoMovieEngineMotionKeyCurve.IRotationKey => {
        const source: IAutoMovieQuaternion = read(time);
        const turn: number = knots.values[i]![0]!;
        const value: IAutoMovieQuaternion =
          turn === 0
            ? source
            : AutoMovieEngineQuaternion.multiply(
                humanPostureHeading({ yaw: turn, pitch: 0, roll: 0 }),
                source,
              );
        return { type: i === 0 || i === knots.times.length - 1 ? "stop" : "pass", time, value };
      },
    ),
  });
}
