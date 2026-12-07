import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareHumanCollidersDistance } from "../collider-distance/prepareHumanCollidersDistance";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import { bisectCatchSphereHandOffset } from "./bisectCatchSphereHandOffset";
import { catchSphereHandPart } from "./catchSphereHandPart";
import { hasCatchSpherePalmCollider } from "./hasCatchSpherePalmCollider";
import { readCatchSpherePalm } from "./readCatchSpherePalm";

/**
 * Find where the posed hand first clears the sphere along the palm normal.
 *
 * The solve includes the posed digits. A relaxed thumb can stand ahead of the
 * palm and make first contact.
 */
export function prepareCatchSphereHandSupportIn(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  shape: IAutoMovieMotionHumanHand.Shape,
): (radius: number) => number | undefined {
  const socket: ReturnType<typeof readCatchSpherePalm> = readCatchSpherePalm(
    body,
    side,
  );
  if (!hasCatchSpherePalmCollider(body, socket)) return (): undefined => undefined;
  const joints: IAutoMovieJointPose[] = Object.entries(
    HumanHandShape(side, shape),
  ).map(
    ([bone, a]): IAutoMovieJointPose => ({
      bone: bone as AutoMovieHumanoidBone,
      flexion: a![0],
      abduction: a![1],
      twist: a![2],
    }),
  );
  const posed: IAutoMovieResolvedBones = preparePoseBones(body)({
    skeleton: body.skeleton.id,
    root: null,
    joints,
  });
  const hand: IAutoMovieResolvedBone | undefined =
    posed[AutoMovieEngineBoneIndex[socket.bone]];
  if (hand === undefined) return (): undefined => undefined;
  const held: IAutoMovieResolvedBones = posed.map(
    (
      bone: IAutoMovieResolvedBone | undefined,
    ): IAutoMovieResolvedBone | undefined =>
      bone !== undefined && catchSphereHandPart(bone.bone, side)
        ? bone
        : undefined,
  );
  const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    hand.worldPosition,
    AutoMovieEngineQuaternion.rotateVector(hand.worldRotation, socket.point),
  );
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(hand.worldRotation, socket.normal),
  );
  const distance = prepareHumanCollidersDistance(body)(held);
  const reach: number = body.measure.hand;
  // Within, the sphere holds the palm's point; past a hand's length off it,
  // no part of the hand reaches it.
  return (radius: number): number | undefined =>
    bisectCatchSphereHandOffset(
      (offset: number): number =>
        distance(
          AutoMovieEngineVector3.add(
            point,
            AutoMovieEngineVector3.scale(normal, radius + offset),
          ),
        ).distance - radius,
      -radius,
      reach,
    );
}
