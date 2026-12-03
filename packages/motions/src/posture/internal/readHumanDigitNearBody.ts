import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanShapeFramingSphere } from "./prepareHumanShapeFramingSphere";
import { prepareHumanColliderPlacementPlace } from "./prepareHumanColliderPlacementPlace";
import { HUMAN_HAND_OWN_BONES } from "./HUMAN_HAND_OWN_BONES";
import type { IHumanBall } from "./IHumanBall";
import type { IHumanColliderPlacementPlaced } from "./IHumanColliderPlacementPlaced";

/* The digit query's prepared geometry follows its segment through placement. */
export function prepareHumanDigitColliders(
  body: IAutoMovieMotionHumanBody,
): (requested?: readonly AutoMovieHumanoidBone[]) => PlaceHumanDigitColliders {
  const records: readonly IDigitSegment[] = body.colliders.segments.map(
    (segment: IAutoMovieMotionHumanColliders.ISegment): IDigitSegment => ({
      segment,
      read: {
        left: beside("left", segment.bone),
        right: beside("right", segment.bone),
        shapes: segment.shapes.map(
          (shape: IAutoMoviePhysicalShape): IDigitShape => ({
            sphere: prepareHumanShapeFramingSphere(shape),
            distance:
              AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape),
          }),
        ),
      },
    }),
  );
  return (
    requested?: readonly AutoMovieHumanoidBone[],
  ): PlaceHumanDigitColliders => {
    const selected: readonly IDigitSegment[] =
      requested === undefined
        ? records
        : records.filter(({ segment }: IDigitSegment): boolean =>
            requested.some(
              (bone: AutoMovieHumanoidBone): boolean => bone === segment.bone,
            ),
          );
    return prepareHumanColliderPlacementPlace(
      selected.map(
        ({ segment }: IDigitSegment): IAutoMovieMotionHumanColliders.ISegment =>
          segment,
      ),
      (
        _segment: IAutoMovieMotionHumanColliders.ISegment,
        place: number,
      ): IDigitSegmentRead => selected[place]!.read,
    );
  };
}

function beside(side: AutoMovieHumanSide, bone: string): boolean {
  return (
    !bone.startsWith(side) ||
    !(
      HUMAN_HAND_OWN_BONES.test(bone.slice(side.length)) ||
      bone === `${side}LowerArm`
    )
  );
}

/*
 * The body's colliders near a hand, in the world: every shape but its own
 * hand's and forearm's whose bounding sphere lies within a hand's length of the
 * hand.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Returns: The reader of nearby shape distances from the posed bones and the
 * corresponding tagged collider placement.
 */
export function prepareReadHumanDigitNearBody(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  bones: IAutoMovieResolvedBones,
  placed: readonly IHumanDigitColliderPlacement[],
) => AutoMovieEnginePhysics.ISegmentDistance[] {
  const wrist: number = AutoMovieEngineBoneIndex[`${side}Hand`];
  const measure: number = body.measure.hand;
  return (
    bones: IAutoMovieResolvedBones,
    placed: readonly IHumanDigitColliderPlacement[],
  ): AutoMovieEnginePhysics.ISegmentDistance[] => {
    const hand: IAutoMovieVector3 = bones[wrist]!.worldPosition;
    const near: AutoMovieEnginePhysics.ISegmentDistance[] = [];
    for (const { pose, prepared } of placed) {
      if (!prepared[side]) continue;
      for (const { sphere, distance } of prepared.shapes) {
        const ball: IHumanBall = sphere(pose);
        if (
          AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(ball.centre, hand),
          ) < ball.radius + measure
        )
          near.push(distance(pose));
      }
    }
    return near;
  };
}

export type PlaceHumanDigitColliders = (
  bones: IAutoMovieResolvedBones,
) => IHumanDigitColliderPlacement[];

export type IHumanDigitColliderPlacement =
  IHumanColliderPlacementPlaced<IDigitSegmentRead>;

interface IDigitSegment {
  segment: IAutoMovieMotionHumanColliders.ISegment;
  read: IDigitSegmentRead;
}

interface IDigitSegmentRead {
  left: boolean;
  right: boolean;
  shapes: readonly IDigitShape[];
}

interface IDigitShape {
  sphere: (pose: IAutoMovieRigidTransform) => IHumanBall;
  distance: (
    pose: IAutoMovieRigidTransform,
  ) => AutoMovieEnginePhysics.ISegmentDistance;
}
