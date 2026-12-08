import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { prepareHumanRootTrack } from "../../prepared-tracks/prepareHumanRootTrack";
import type { IHumanWalkFootKey } from "../../walk-foot-contacts/IHumanWalkFootKey";
import type { IHumanWalkPlan } from "../../walk-footprints/IHumanWalkPlan";
import type { IHumanWalkStep } from "../../walk-footprints/IHumanWalkStep";
import type { IRootKey } from "./IRootKey";
import { SWAY } from "./SWAY";
import { prepareBearingRotation } from "./prepareBearingRotation";
import { prepareHeight } from "./prepareHeight";

/**
 * The root: over the feet's middle at each landing, swayed toward the stance
 * foot at each mid-swing, and never above what a planted leg reaches.
 */
export function root(
  context: IAutoMovieMotionHumanActionContext,
  plan: IHumanWalkPlan,
  left: readonly IHumanWalkFootKey[],
  right: readonly IHumanWalkFootKey[],
  start: number,
  end: number,
): IAutoMovieMotionHumanPreparedRoot {
  const entered: IAutoMovieVector3 = context.entry.posture.root;
  const height: (key: IRootKey) => number = prepareHeight(
    context,
    left,
    right,
    plan.ground !== undefined,
  );
  const origin: IAutoMovieVector3 = plan.ground === undefined
    ? entered
    : { ...entered, y: plan.ground.entry };
  const sway: number = SWAY * context.body.measure.hipHeight;
  const places: IRootKey[] = plan.steps.flatMap(
    (
      step: IHumanWalkStep,
      i: number,
      steps: readonly IHumanWalkStep[],
    ): IRootKey[] => {
      const before: IAutoMovieVector3 = steps[i - 1]?.middle ?? origin;
      const side: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        humanPostureHeading({ yaw: step.heading, pitch: 0, roll: 0 }),
        { x: step.side === "left" ? -sway : sway, y: 0, z: 0 },
      );
      return [
        {
          time: (step.lifts + step.lands) / 2,
          place: AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.prepareLerp(before, step.middle)(0.5),
            side,
          ),
          yaw: step.heading,
        },
        { time: step.lands, place: step.middle, yaw: step.heading },
      ];
    },
  );
  const planned: IAutoMovieMotionHumanPreparedRoot = prepareHumanRootTrack({
    start,
    end,
    position: [
      { type: "stop", time: start, value: entered },
      ...places.map(
        (key: IRootKey, i: number): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
          type: i === places.length - 1 ? "stop" : "pass",
          time: start + key.time,
          value: { ...key.place, y: height(key) },
        }),
      ),
    ],
    rotation: [
      {
        type: "stop",
        time: start,
        value: humanPostureHeading(context.entry.posture),
      },
      ...places.map(
        (
          key: IRootKey,
          i: number,
        ): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
          type: i === places.length - 1 ? "stop" : "pass",
          time: start + key.time,
          value: humanPostureHeading({ yaw: key.yaw, pitch: 0, roll: 0 }),
        }),
      ),
    ],
  });
  return {
    ...planned,
    rotation: prepareBearingRotation(plan, planned.rotation, start),
  };
}
