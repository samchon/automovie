import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import type { IHumanWalkFootKey } from "../../walk-foot-contacts/IHumanWalkFootKey";
import type { IRootKey } from "./IRootKey";
import { LEAST } from "./LEAST";
import { prepareBefore } from "./prepareBefore";

/**
 * The root's height at a key: the highest from which both legs, bent the least
 * at the knee, reach their ankles, and never above standing.
 */
export function prepareHeight(
  context: IAutoMovieMotionHumanActionContext,
  left: readonly IHumanWalkFootKey[],
  right: readonly IHumanWalkFootKey[],
  grounded: boolean,
): (key: IRootKey) => number {
  const { thigh, shank, hipHeight, hipHalfWidth }: typeof context.body.measure =
    context.body.measure;
  const knee: number = (LEAST * Math.PI) / 180;
  const reach: number = Math.sqrt(
    thigh * thigh + shank * shank + 2 * thigh * shank * Math.cos(knee),
  );
  function prepareLeg(
    keys: readonly IHumanWalkFootKey[],
    hipAt: IAutoMovieVector3,
  ): (key: IRootKey) => number {
    const before: (time: number) => IHumanWalkFootKey = prepareBefore(keys);
    return (key: IRootKey): number => {
      const { ankle }: IHumanWalkFootKey = before(key.time);
      const hip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        key.place,
        AutoMovieEngineQuaternion.rotateVector(
          humanPostureHeading({ yaw: key.yaw, pitch: 0, roll: 0 }),
          hipAt,
        ),
      );
      const apart: number = AutoMovieEngineVector3.horizontalDistance(
        hip,
        ankle,
      );
      return (
        ankle.y + Math.sqrt(Math.max(0, reach * reach - apart * apart)) - hipHeight
      );
    };
  }
  const leftLeg: (key: IRootKey) => number = prepareLeg(left, {
    x: hipHalfWidth,
    y: 0,
    z: 0,
  });
  const rightLeg: (key: IRootKey) => number = prepareLeg(right, {
    x: -hipHalfWidth,
    y: 0,
    z: 0,
  });
  return (key: IRootKey): number =>
    Math.min(grounded ? key.place.y : 0, leftLeg(key), rightLeg(key));
}
