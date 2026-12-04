import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { humanPostureHeading } from "../../../posture/internal/humanPostureHeading";
import { preparePoseBones } from "../../../posture/internal/preparePoseBones";
import type { IRideRestingHandsRests } from "./IRideRestingHandsRests";
import type { IRideRestingHandsRest } from "./IRideRestingHandsRest";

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
): IRideRestingHandsRests {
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
  const rests: IRideRestingHandsRests = {};
  for (const side of sides) {
    const hand: IAutoMovieResolvedBone =
      bones[
        side === "left"
          ? AutoMovieEngineBoneIndex.leftHand
          : AutoMovieEngineBoneIndex.rightHand
      ]!;
    const rest: IRideRestingHandsRest = {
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

export type { IRideRestingHandsRest } from "./IRideRestingHandsRest";

export type { IRideRestingHandsRests } from "./IRideRestingHandsRests";

export { prepareRideRestingHandsPlace } from "./prepareRideRestingHandsPlace";
