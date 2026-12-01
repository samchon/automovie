import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMoviePhysicalShape,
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
export function humanMaterialContactPreparePair(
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
  const first: ( bones: IAutoMovieResolvedBones, ) => IHumanColliderPlacementPlaced[] =
    prepareHumanCollidersPlaced(body, [own]);
  const second: ( bones: IAutoMovieResolvedBones, ) => IHumanColliderPlacementPlaced[] =
    prepareHumanCollidersPlaced(partner, [other]);
  const ownIndex: number = AutoMovieEngineBoneIndex[own];
  const otherIndex: number = AutoMovieEngineBoneIndex[other];
  return (a, b, ownNormal, otherNormal, tolerance) => {
    if (AutoMovieEngineVector3.dot(ownNormal, otherNormal) >= 0)
      return undefined;
    const ownBone: IAutoMovieResolvedBone | undefined = a[ownIndex];
    const otherBone: IAutoMovieResolvedBone | undefined = b[otherIndex];
    if (ownBone === undefined || otherBone === undefined) return undefined;
    let best: number = Infinity;
    let pair: IHumanMaterialContactPair | undefined;
    for (const x of first(a))
      for (const y of second(b))
        for (const sx of x.shapes)
          for (const sy of y.shapes) {
            const gap: number =
              AutoMovieEnginePhysics.physicalShapePairDistance(
                x.pose,
                sx,
                y.pose,
                sy,
              );
            if (Math.abs(gap) > tolerance || Math.abs(gap) >= best) continue;
            const support =
              (
                pose: IAutoMovieRigidTransform,
                shape: IAutoMoviePhysicalShape,
              ): AutoMovieEnginePhysicsGjkTypes.Support =>
              (direction: IAutoMovieVector3): IAutoMovieVector3 =>
                AutoMovieEnginePhysics.physicalShapeSupport(
                  pose,
                  shape,
                  direction,
                );
            const ax: AutoMovieEnginePhysicsGjkTypes.Support = support(
              x.pose,
              sx,
            );
            const by: AutoMovieEnginePhysicsGjkTypes.Support = support(
              y.pose,
              sy,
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
            const receiving: IAutoMoviePhysicalShapeNearest.IResult = AutoMovieEnginePhysics.physicalShapeNearest(
              y.pose,
              sy,
              onOther,
              onOther,
            );
            const held: IAutoMoviePhysicalShapeNearest.IResult = AutoMovieEnginePhysics.physicalShapeNearest(
              x.pose,
              sx,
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
