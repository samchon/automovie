import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";

/*
 * Read the resting hands where the ride is entered.
 * Parameter body: The body.
 * Parameter seated: The seated posture the ride is entered with.
 * Parameter entry: The pose displayed at the entry.
 * Parameter sides: The hands that take no grip of the ride, each side once: the
 * one caller (`HumanRide`) filters `["left", "right"]`, so a bone is requested
 * once and the old dedupe of the requested bones has nothing to remove.
 * Returns: Each such hand's wrist and elbow in the seated root frame; none for
 * no side.
 */
export function RideRestingHands(
  body: IAutoMovieMotionHumanBody,
  seated: IAutoMovieMotionHumanPosture,
  entry: IAutoMoviePose,
  sides: readonly AutoMovieHumanSide[],
): RideRestingHands.Rests {
  if (sides.length === 0) return {};
  const bones: IAutoMovieResolvedBones = preparePoseBones(
    body,
    sides.flatMap((side: AutoMovieHumanSide): AutoMovieHumanoidBone[] =>
      side === "left"
        ? ["leftLowerArm", "leftHand"]
        : ["rightLowerArm", "rightHand"],
    ),
  )(entry);
  const back: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    humanPostureHeading(seated),
  );
  function local(point: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      back,
      AutoMovieEngineVector3.subtract(point, seated.root),
    );
  }
  const rests: RideRestingHands.Rests = {};
  for (const side of sides) {
    const hand: IAutoMovieResolvedBone =
      bones[
        side === "left"
          ? AutoMovieEngineBoneIndex.leftHand
          : AutoMovieEngineBoneIndex.rightHand
      ]!;
    const rest: RideRestingHands.IRest = {
      offset: local(hand.worldPosition),
      turn: AutoMovieEngineQuaternion.multiply(back, hand.worldRotation),
      elbow: local(
        bones[
          side === "left"
            ? AutoMovieEngineBoneIndex.leftLowerArm
            : AutoMovieEngineBoneIndex.rightLowerArm
        ]!.worldPosition,
      ),
    };
    if (side === "left") rests.left = rest;
    else rests.right = rest;
  }
  return rests;
}

/*
 * A ride's hands that take none of its grips (`HumanRide`): an arm its seated
 * entry poses by its joints, which the trunk carries, and an arm that keeps a
 * held prop where the entry displays it (`HeldRideArms`), which the support
 * carries. An equestrian articulation bends the trunk over the pelvis and tips
 * the pelvis with the stride (the jump's two-point flexes the spine and chest
 * forward while the seat lifts), so a hand the chest carries swings back and
 * down into the thigh it rested on, and a hand the saddle carries is left
 * behind by the trunk it hangs from. Under an articulation both ride the pelvis
 * instead: the wrist, its turn and the elbow keep the places they had in the
 * seated posture's root frame, carried by the posture's root and heading at
 * each second.
 */
export namespace RideRestingHands {
  /*
   * A resting hand's wrist in the seated posture's root frame.
   */
  export interface IRest {
    /*
     * The wrist from the seated root, in the seated heading's frame, metres.
     */
    offset: IAutoMovieVector3;

    /*
     * The hand's rotation in the seated heading's frame.
     */
    turn: IAutoMovieQuaternion;

    /*
     * The elbow from the seated root, in the seated heading's frame, metres:
     * the arm's bend hint, so the arm keeps the side its elbow was displayed
     * on.
     */
    elbow: IAutoMovieVector3;
  }

  /*
   * Each resting hand's wrist, by side.
   */
  export type Rests = Partial<Record<AutoMovieHumanSide, IRest>>;

  /*
   * Prepare a resting hand's arm goal on a posture: its wrist, its turn and its
   * elbow carried by the posture's root and heading.
   * Parameter rest: The hand's wrist and elbow in the seated root frame.
   * Returns: The reader of the arm's goal, world metres, from the ride's
   * posture at the second, articulated.
   */
  export function preparePlace(
    rest: IRest,
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieHumanLimbGoal {
    return (posture: IAutoMovieMotionHumanPosture): IAutoMovieHumanLimbGoal => {
      const heading: IAutoMovieQuaternion = humanPostureHeading(posture);
      return {
        point: AutoMovieEngineVector3.add(
          posture.root,
          AutoMovieEngineQuaternion.rotateVector(heading, rest.offset),
        ),
        rotation: AutoMovieEngineQuaternion.multiply(heading, rest.turn),
        bend: AutoMovieEngineVector3.add(
          posture.root,
          AutoMovieEngineQuaternion.rotateVector(heading, rest.elbow),
        ),
      };
    };
  }
}
