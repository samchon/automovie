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
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareResolveHumanTrunk } from "../../compose/internal/resolveHumanTrunk";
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
    (arm: AutoMovieHumanSide): IArm =>
      arm === "left"
        ? {
            arm,
            upperArm: AutoMovieEngineBoneIndex.leftUpperArm,
            local: { x: 1, y: -0.5, z: 0 },
            place: HumanHand.preparePlace(body, arm, "grip", "relaxed"),
            goal: (limbs) => limbs.leftArm,
            set: (limbs, placed): void => {
              limbs.leftArm = placed;
            },
          }
        : {
            arm,
            upperArm: AutoMovieEngineBoneIndex.rightUpperArm,
            local: { x: -1, y: -0.5, z: 0 },
            place: HumanHand.preparePlace(body, arm, "grip", "relaxed"),
            goal: (limbs) => limbs.rightArm,
            set: (limbs, placed): void => {
              limbs.rightArm = placed;
            },
          },
  );
  const resolveTrunk: ReturnType<typeof prepareResolveHumanTrunk> =
    prepareResolveHumanTrunk(body);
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
      const trunk: IAutoMovieResolvedBones = resolveTrunk(posture);
      const chest: IAutoMovieQuaternion =
        trunk[AutoMovieEngineBoneIndex.chest]!.worldRotation;
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
      for (const reach of arms) {
        const goal: IAutoMovieHumanLimbGoal | undefined = reach.goal(limbs);
        if (goal === undefined || goal.rotation === undefined) continue;
        const shoulder: IAutoMovieVector3 =
          trunk[reach.upperArm]!.worldPosition;
        const wrist: IAutoMovieVector3 = reach.place(
          goal.point,
          goal.rotation,
        ).point;
        const outward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
          AutoMovieEngineQuaternion.rotateVector(chest, reach.local),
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
        reach.set(limbs, placed);
      }
      return { ...posture, limbs };
    },
  };
}

/*
 * One arm of the pair: its side, its upper arm's bone, the side of the chest
 * frame it lies on and its goal's place in the limbs.
 */
interface IArm {
  arm: AutoMovieHumanSide;
  upperArm: number;
  local: IAutoMovieVector3;
  place: ReturnType<typeof HumanHand.preparePlace>;
  goal(
    limbs: IAutoMovieMotionHumanPosture["limbs"],
  ): IAutoMovieHumanLimbGoal | undefined;
  set(
    limbs: IAutoMovieMotionHumanPosture["limbs"],
    placed: IAutoMovieHumanLimbGoal,
  ): void;
}
