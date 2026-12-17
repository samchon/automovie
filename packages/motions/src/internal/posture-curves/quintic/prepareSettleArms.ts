import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";

/** Approach or leave a hold on the moving root, using the displayed free arm. */
export function prepareSettleArms(
  body: IAutoMovieMotionHumanBody,
  first: IAutoMovieMotionHumanPosture,
  last: IAutoMovieMotionHumanPosture,
) {
  const sides = (["left", "right"] as const).filter((side) =>
    (first.limbs[`${side}Arm`] === undefined) !==
    (last.limbs[`${side}Arm`] === undefined),
  );
  if (sides.length === 0) return undefined;
  const demand = sides.flatMap((side) =>
    [`${side}LowerArm`, `${side}Hand`] as const,
  );
  const resolve = prepareResolveHumanPosture(body, demand);
  const read = preparePoseBones(body, demand);
  const from = local(first);
  const to = local(last);
  const tracks = sides.map((side) => {
    const a = from(side);
    const b = to(side);
    return {
      limb: `${side}Arm` as const,
      point: AutoMovieCoreVector3.prepareLerp(a.point, b.point),
      bend: AutoMovieCoreVector3.prepareLerp(a.bend, b.bend),
      rotation: AutoMovieCoreQuaternion.prepareSlerp(a.rotation, b.rotation),
    };
  });
  return (
    root: IAutoMovieVector3,
    heading: IAutoMovieQuaternion,
    weight: number,
  ): IAutoMovieMotionHumanPosture["limbs"] => {
    const arms: IAutoMovieMotionHumanPosture["limbs"] = {};
    for (const track of tracks) {
      const goal: IAutoMovieHumanLimbGoal = {
        point: world(track.point(weight)),
        bend: world(track.bend(weight)),
        rotation: AutoMovieCoreQuaternion.multiply(
          heading,
          track.rotation(weight),
        ),
        elbow: "placed",
      };
      arms[track.limb] = goal;
    }
    return arms;

    function world(point: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieCoreVector3.add(
        root,
        AutoMovieCoreQuaternion.rotateVector(heading, point),
      );
    }
  };

  function local(posture: IAutoMovieMotionHumanPosture) {
    const bones = read(resolve(posture).pose);
    const inverse = AutoMovieCoreQuaternion.inverse(
      humanPostureHeading(posture),
    );
    return (side: "left" | "right") => {
      const hand = bones[AutoMovieCoreBoneIndex[`${side}Hand`]]!;
      const elbow = bones[AutoMovieCoreBoneIndex[`${side}LowerArm`]]!;
      return {
        point: offset(hand.worldPosition),
        bend: offset(elbow.worldPosition),
        rotation: AutoMovieCoreQuaternion.multiply(inverse, hand.worldRotation),
      };
    };
    function offset(point: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieCoreQuaternion.rotateVector(
        inverse,
        AutoMovieCoreVector3.subtract(point, posture.root),
      );
    }
  }
}
