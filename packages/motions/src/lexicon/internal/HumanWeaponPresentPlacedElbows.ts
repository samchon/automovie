import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { resolveHumanTrunk } from "../../compose/internal/resolveHumanTrunk";
import { HumanHand } from "../../posture/internal/HumanHand";
import { prepareHumanWeaponPresentElbowOn } from "./HumanWeaponPresentElbowOn";

/*
 * Prepare two arms on one weapon with their elbows placed outside each other: at
 * each second each arm's elbow is put on the circle one upper arm from its
 * shoulder and one forearm from its wrist, at the point nearest outward and a
 * little down on its own side, and the goal names it authoritative (`elbow:
 * "placed"`); an arm whose wrist lies past its reach keeps the law's own hint.
 * The arms' order, bones and sides are fixed here, and the segment lengths of
 * the elbow's circle.
 */
export function prepareHumanWeaponPresentPlacedElbows(
  body: IAutoMovieMotionHumanBody,
  plan: IAutoMovieMotionHumanActionPlan,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanActionPlan {
  const elbowOn: ReturnType<typeof prepareHumanWeaponPresentElbowOn> =
    prepareHumanWeaponPresentElbowOn(body.measure.upperArm, body.measure.forearm);
  const sides: readonly AutoMovieHumanSide[] = [
    side,
    side === "left" ? "right" : "left",
  ];
  const arms: readonly IArm[] = sides.map(
    (arm: AutoMovieHumanSide): IArm => ({
      arm,
      upperArm:
        arm === "left"
          ? AutoMovieEngineBoneIndex.leftUpperArm
          : AutoMovieEngineBoneIndex.rightUpperArm,
      across: arm === "left" ? 1 : -1,
    }),
  );
  return {
    ...plan,
    posture: (
      t: number,
      channels?: readonly AutoMovieMotionHumanChannel[],
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture => {
      const posture: IAutoMovieMotionHumanPosture = plan.posture(
        t,
        channels,
        projection,
      );
      const trunk: ReturnType<typeof resolveHumanTrunk> = resolveHumanTrunk(
        body,
        posture,
      );
      const chest: IAutoMovieQuaternion =
        trunk[AutoMovieEngineBoneIndex.chest]!.worldRotation;
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
      for (const reach of arms) {
        const goal: IAutoMovieHumanLimbGoal | undefined =
          reach.arm === "left" ? limbs.leftArm : limbs.rightArm;
        if (goal === undefined || goal.rotation === undefined) continue;
        const shoulder: IAutoMovieVector3 =
          trunk[reach.upperArm]!.worldPosition;
        const wrist: IAutoMovieVector3 = HumanHand.place(
          body,
          reach.arm,
          "grip",
          goal.point,
          goal.rotation,
          "relaxed",
        ).point;
        const outward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
          AutoMovieEngineQuaternion.rotateVector(chest, {
            x: reach.across,
            y: -0.5,
            z: 0,
          }),
        );
        const elbow: IAutoMovieVector3 | undefined = elbowOn(
          shoulder,
          wrist,
          outward,
        );
        if (elbow === undefined) continue;
        const placed: IAutoMovieHumanLimbGoal = {
          ...goal,
          bend: elbow,
          elbow: "placed",
        };
        if (reach.arm === "left") limbs.leftArm = placed;
        else limbs.rightArm = placed;
      }
      return { ...posture, limbs };
    },
  };
}

interface IArm {
  arm: AutoMovieHumanSide;
  upperArm: number;
  across: number;
}
