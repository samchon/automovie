import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanContactWindow,
  IAutoMoviePhysicalShapeNearest,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IHumanMaterialContactPair } from "./IHumanMaterialContactPair";
import type { IHumanColliderPlacementPlaced } from "./IHumanColliderPlacementPlaced";
import { prepareHumanCollidersPlaced } from "./prepareHumanCollidersPlaced";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { AutoMovieEnginePhysicsGjkTypes } from "@automovie/engine";

/*
 * Bind two body exteriors. Read the nearest actual solids from their
 * displayed frames, and express the common pair in the receiving bones'
 * frames. Both outward directions must face each other.
 */
export function prepareHumanMaterialContactPair(
  body: IAutoMovieMotionHumanBody,
  own: AutoMovieHumanoidBone,
  partner: IAutoMovieMotionHumanBody,
  other: AutoMovieHumanoidBone,
): (
  a: IAutoMovieResolvedBones,
  b: IAutoMovieResolvedBones,
  ownNormal: IAutoMovieVector3,
  otherNormal: IAutoMovieVector3,
  tolerance: number,
) => IHumanMaterialContactPair | undefined {
  const first: (
    bones: IAutoMovieResolvedBones,
  ) => IHumanColliderPlacementPlaced[] = prepareHumanCollidersPlaced(body, [
    own,
  ]);
  const second: (
    bones: IAutoMovieResolvedBones,
  ) => IHumanColliderPlacementPlaced[] = prepareHumanCollidersPlaced(partner, [
    other,
  ]);
  const ownIndex: number = AutoMovieEngineBoneIndex[own];
  const otherIndex: number = AutoMovieEngineBoneIndex[other];

  // The segments carrying each bone are the ones its placement returns, in
  // their order, so every shape and every pair of shapes is prepared once
  // here.
  const ownSegments: readonly IAutoMovieMotionHumanColliders.ISegment[] =
    body.colliders.segments.filter(
      (segment: IAutoMovieMotionHumanColliders.ISegment): boolean =>
        segment.bone === own,
    );
  const otherSegments: readonly IAutoMovieMotionHumanColliders.ISegment[] =
    partner.colliders.segments.filter(
      (segment: IAutoMovieMotionHumanColliders.ISegment): boolean =>
        segment.bone === other,
    );
  const ownShapes: IShape[][] = ownSegments.map(
    (segment: IAutoMovieMotionHumanColliders.ISegment): IShape[] =>
      segment.shapes.map(prepareShape),
  );
  const otherShapes: IShape[][] = otherSegments.map(
    (segment: IAutoMovieMotionHumanColliders.ISegment): IShape[] =>
      segment.shapes.map(prepareShape),
  );
  const distances: IDistance[][][][] = ownSegments.map(
    (x: IAutoMovieMotionHumanColliders.ISegment): IDistance[][][] =>
      otherSegments.map(
        (y: IAutoMovieMotionHumanColliders.ISegment): IDistance[][] =>
          x.shapes.map((sx: IShapeOf): IDistance[] =>
            y.shapes.map(
              (sy: IShapeOf): IDistance =>
                AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
                  sx,
                  sy,
                ),
            ),
          ),
      ),
  );
  return (a, b, ownNormal, otherNormal, tolerance) => {
    if (AutoMovieEngineVector3.dot(ownNormal, otherNormal) >= 0)
      return undefined;
    const ownBone: IAutoMovieResolvedBone | undefined = a[ownIndex];
    const otherBone: IAutoMovieResolvedBone | undefined = b[otherIndex];
    if (ownBone === undefined || otherBone === undefined) return undefined;
    let best: number = Infinity;
    let pair: IHumanMaterialContactPair | undefined;
    for (const [i, x] of first(a).entries())
      for (const [j, y] of second(b).entries())
        for (const [p] of x.shapes.entries())
          for (const [q] of y.shapes.entries()) {
            const gap: number = distances[i]![j]![p]![q]!(x.pose, y.pose);
            if (Math.abs(gap) > tolerance || Math.abs(gap) >= best) continue;
            const mine: IShape = ownShapes[i]![p]!;
            const theirs: IShape = otherShapes[j]![q]!;
            const ax: AutoMovieEnginePhysicsGjkTypes.Support = supported(
              mine,
              x.pose,
            );
            const by: AutoMovieEnginePhysicsGjkTypes.Support = supported(
              theirs,
              y.pose,
            );
            const onOther: IAutoMovieVector3 =
              AutoMovieEnginePhysics.physicalShapeGjkWitness(
                ax,
                by,
                1e-8,
              ).point;
            const onOwn: IAutoMovieVector3 =
              AutoMovieEnginePhysics.physicalShapeGjkWitness(
                by,
                ax,
                1e-8,
              ).point;
            // The simplex's overlap witness can lie inside either solid.
            // Recover the actual exterior before publishing either frame.
            const receiving: IAutoMoviePhysicalShapeNearest.IResult =
              theirs.nearest(y.pose, onOther, onOther);
            const held: IAutoMoviePhysicalShapeNearest.IResult = mine.nearest(
              x.pose,
              onOwn,
              onOwn,
            );
            if (
              AutoMovieEngineVector3.dot(receiving.normal, otherNormal) < 0 ||
              AutoMovieEngineVector3.dot(held.normal, ownNormal) < 0
            )
              continue;
            function contact(
              point: IAutoMovieVector3,
              normal: IAutoMovieVector3,
              supported: AutoMovieHumanoidBone,
              receiving: IAutoMovieResolvedBone,
            ): IAutoMovieMotionHumanContactWindow.IMaterial {
              const inverse: IAutoMovieRigidTransform["rotation"] =
                AutoMovieEngineQuaternion.inverse(receiving.worldRotation);
              return {
                bone: supported,
                point: AutoMovieEngineQuaternion.rotateVector(
                  inverse,
                  AutoMovieEngineVector3.subtract(
                    point,
                    receiving.worldPosition,
                  ),
                ),
                normal: AutoMovieEngineQuaternion.rotateVector(
                  inverse,
                  normal,
                ),
                clearance: gap,
              };
            }
            pair = {
              first: contact(
                receiving.point,
                receiving.normal,
                own,
                otherBone,
              ),
              second: contact(held.point, held.normal, other, ownBone),
            };
            best = Math.abs(gap);
          }
    return pair;
  };
}

/*
 * A shape's support and nearest-point readers.
 */
function prepareShape(shape: IShapeOf): IShape {
  return {
    support: AutoMovieEnginePhysics.preparePhysicalShapeSupport(shape),
    nearest: AutoMovieEnginePhysics.preparePhysicalShapeNearest(shape),
  };
}

/*
 * A shape's support mapping at a pose.
 */
function supported(
  shape: IShape,
  pose: IAutoMovieRigidTransform,
): AutoMovieEnginePhysicsGjkTypes.Support {
  return (direction: IAutoMovieVector3): IAutoMovieVector3 =>
    shape.support(pose, direction);
}

/*
 * A shape's prepared readers.
 */
interface IShape {
  support: ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapeSupport
  >;
  nearest: ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapeNearest
  >;
}

type IShapeOf = IAutoMovieMotionHumanColliders.ISegment["shapes"][number];

type IDistance = ReturnType<
  typeof AutoMovieEnginePhysics.preparePhysicalShapePairDistance
>;
