import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanGripChain } from "../../compose/internal/humanGripChain";
import { HUMAN_DIGIT_NAMES } from "./HUMAN_DIGIT_NAMES";
import { HUMAN_HAND_OWN_BONES } from "./HUMAN_HAND_OWN_BONES";
import { readHumanDigitPhalanges } from "./readHumanDigitPhalanges";
import { humanShapeFramingSphere } from "./humanShapeFramingSphere";
import type { IHumanBall } from "./IHumanBall";

/*
 * Prepare the digit/body penetration predicate for a stance whose two
 * complete arms rotate rigidly about their shoulders. Digit capsule endpoints
 * and each hull stay in their original frames. Only the relative transform
 * between a hand and another shoulder or a static collider changes. A
 * numerically ambiguous contact asks its caller for the original world-space
 * predicate.
 */
export function prepareHumanDigitHanging(
  body: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
  placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  left: readonly AutoMovieHumanoidBone[],
  right: readonly AutoMovieHumanoidBone[],
):
  | ((
      shoulders: IAutoMovieResolvedBones,
    ) => boolean | undefined)
  | undefined {
  const hands: IHangingHand[] = [];
  for (const side of ["left", "right"] as const) {
    const carried: readonly AutoMovieHumanoidBone[] =
      side === "left" ? left : right;
    const joint: AutoMovieHumanoidBone = `${side}UpperArm`;
    if (!carried.includes(`${side}Hand`)) return undefined;
    const digits: IHangingDigit[] = [];
    for (const digit of HUMAN_DIGIT_NAMES) {
      const chain: IAutoMovieCurlChainUntilContact.IChain = humanGripChain(
        body,
        side,
        digit,
      );
      if (
        !chain.bones.every((bone: AutoMovieHumanoidBone): boolean =>
          carried.includes(bone),
        )
      )
        return undefined;
      digits.push({
        points: readHumanDigitPhalanges(bones, chain),
        radii: chain.radii,
      });
    }
    const shapes: IHangingShape[] = [];
    for (const collider of placed) {
      if (
        collider.bone.startsWith(side) &&
        (HUMAN_HAND_OWN_BONES.test(collider.bone.slice(side.length)) ||
          collider.bone === `${side}LowerArm`)
      )
        continue;
      for (const shape of collider.shapes) {
        const sphere: IHumanBall =
          humanShapeFramingSphere(collider.pose, shape);
        shapes.push({
          shape,
          pose: collider.pose,
          sphere,
          carrier: left.includes(collider.bone)
            ? 0
            : right.includes(collider.bone)
              ? 1
              : -1,
        });
      }
    }
    hands.push({
      shoulder: bones[AutoMovieEngineBoneIndex[joint]]!,
      hand: bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!.worldPosition,
      digits,
      shapes,
    });
  }
  return (
    shoulders: IAutoMovieResolvedBones,
  ): boolean | undefined => {
    for (const hand of hands) {
      const before: IAutoMovieVector3 = hand.shoulder.worldPosition;
      const after: IAutoMovieVector3 | undefined = shoulders[AutoMovieEngineBoneIndex[hand.shoulder.bone]]?.worldPosition;
      if (
        after === undefined ||
        !Object.is(before.x, after.x) ||
        !Object.is(before.y, after.y) ||
        !Object.is(before.z, after.z)
      )
        return undefined;
    }
    const turns: IAutoMovieQuaternion[] = hands.map(
      (hand: IHangingHand): IAutoMovieQuaternion =>
        AutoMovieEngineQuaternion.multiply(
          shoulders[AutoMovieEngineBoneIndex[hand.shoulder.bone]]!.worldRotation,
          AutoMovieEngineQuaternion.inverse(hand.shoulder.worldRotation),
        ),
    );
    for (const [index, hand] of hands.entries()) {
      const back: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
        turns[index]!,
      );
      const origin: IAutoMovieVector3 = hand.shoulder.worldPosition;
      for (const item of hand.shapes) {
        function point(p: IAutoMovieVector3): IAutoMovieVector3 {
          if (item.carrier === index) return p;
          const moved: IAutoMovieVector3 =
            item.carrier < 0
              ? p
              : about(
                  p,
                  hands[item.carrier]!.shoulder.worldPosition,
                  turns[item.carrier]!,
                );
          return about(moved, origin, back);
        }
        const centre: IAutoMovieVector3 = point(item.sphere.centre);
        const distance: number = AutoMovieEngineVector3.distance(
          centre,
          hand.hand,
        );
        const reach: number = item.sphere.radius + body.measure.hand;
        // A shoulder bin of the original bisection moves a point at radius r
        // by at most 2 r sin(bin/2). Resolve that entire contact neighbourhood
        // with the original world predicate, including frames too distant to
        // represent one such displacement at the running world coordinates.
        const radius: number =
          AutoMovieEngineVector3.distance(hand.hand, origin) +
          body.measure.hand;
        const roundoff: number =
          2 *
          radius *
          Math.sin((AutoMovieEngineRomTolerance * Math.PI) / 360);
        if (
          roundoff <=
          Number.EPSILON *
            Math.max(
              AutoMovieEngineVector3.length(origin),
              AutoMovieEngineVector3.length(centre),
            )
        )
          return undefined;
        if (Math.abs(distance - reach) <= roundoff) return undefined;
        if (distance >= reach) continue;
        const pose: IAutoMovieRigidTransform =
          item.carrier === index
            ? item.pose
            : {
                position: point(item.pose.position),
                rotation: AutoMovieEngineQuaternion.multiply(
                  back,
                  item.carrier < 0
                    ? item.pose.rotation
                    : AutoMovieEngineQuaternion.multiply(
                        turns[item.carrier]!,
                        item.pose.rotation,
                      ),
                ),
              };
        const segmentDistance: (
          from: IAutoMovieVector3,
          to: IAutoMovieVector3,
        ) => number =
          AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(
            pose,
            item.shape,
          );
        for (const digit of hand.digits)
          for (let i: number = 1; i < digit.points.length; ++i) {
            const depth: number =
              digit.radii[i - 1]! -
              segmentDistance(digit.points[i - 1]!, digit.points[i]!);
            if (Math.abs(depth) <= roundoff) return undefined;
            if (depth > 0) return true;
          }
      }
    }
    return false;
  };
}
/*
 * A hand and its original posed digit capsules under the standing shoulder.
 */
interface IHangingHand {
  shoulder: IAutoMovieResolvedBone;
  hand: IAutoMovieVector3;
  digits: IHangingDigit[];
  shapes: IHangingShape[];
}

/*
 * World-metre centres of successive phalanges and each phalanx's capsule
 * radius, by the segment it starts.
 */
interface IHangingDigit {
  points: readonly IAutoMovieVector3[];
  radii: readonly number[];
}

/*
 * A body's placed shape and its carrying shoulder index, or -1 for the fixed
 * trunk.
 */
interface IHangingShape {
  shape: IAutoMoviePhysicalShape;
  pose: IAutoMovieRigidTransform;
  sphere: IHumanBall;
  carrier: number;
}

/*
 * Rotate a world point about an unchanged world origin.
 */
function about(
  point: IAutoMovieVector3,
  origin: IAutoMovieVector3,
  turn: IAutoMovieQuaternion,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    origin,
    AutoMovieEngineQuaternion.rotateVector(
      turn,
      AutoMovieEngineVector3.subtract(point, origin),
    ),
  );
}
