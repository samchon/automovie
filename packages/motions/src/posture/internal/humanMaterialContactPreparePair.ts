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
import { prepareHumanColliderPlacementPlace } from "./humanColliderPlacementPlace";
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
  const ownShapes: IShape[][] = ownSegments.map(({ shapes }) =>
    shapes.map(prepareShape),
  );
  const otherShapes: IShape[][] = otherSegments.map(({ shapes }) =>
    shapes.map(prepareShape),
  );
  const first = prepareHumanColliderPlacementPlace(
    ownSegments,
    (segment, at: number) => ({
      shapes: ownShapes[at]!,
      distances: otherSegments.map((other) =>
        segment.shapes.map((shape: IShapeOf) =>
          other.shapes.map((target: IShapeOf): IDistance =>
            AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
              shape,
              target,
            ),
          ),
        ),
      ),
    }),
  );
  const second = prepareHumanColliderPlacementPlace(
    otherSegments,
    (_, at: number) => ({ at, shapes: otherShapes[at]! }),
  );
  return (a, b, ownNormal, otherNormal, tolerance) => {
    if (AutoMovieEngineVector3.dot(ownNormal, otherNormal) >= 0)
      return undefined;
    const ownBone: IAutoMovieResolvedBone | undefined = a[ownIndex];
    const otherBone: IAutoMovieResolvedBone | undefined = b[otherIndex];
    if (ownBone === undefined || otherBone === undefined) return undefined;
    const mine: ReturnType<typeof first> = first(a);
    if (mine.length === 0) return undefined;
    const theirs: ReturnType<typeof second> = second(b);
    let best: number = Infinity;
    let pair: IHumanMaterialContactPair | undefined;
    for (const x of mine)
      for (const y of theirs)
        for (const [p, ours] of x.prepared.shapes.entries())
          for (const [q, target] of y.prepared.shapes.entries()) {
            const distance: IDistance =
              x.prepared.distances[y.prepared.at]![p]![q]!;
            const gap: number = distance(x.pose, y.pose);
            if (Math.abs(gap) > tolerance || Math.abs(gap) >= best) continue;
            const ax: AutoMovieEnginePhysicsGjkTypes.Support = supported(
              ours,
              x.pose,
            );
            const by: AutoMovieEnginePhysicsGjkTypes.Support = supported(
              target,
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
              target.nearest(y.pose, onOther, onOther);
            const held: IAutoMoviePhysicalShapeNearest.IResult = ours.nearest(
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
