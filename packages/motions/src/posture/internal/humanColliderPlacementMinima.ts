import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineBoneIndex,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IHumanColliderPlacementMinimaSelection } from "./IHumanColliderPlacementMinimaSelection";

/*
 * Stage the original placement phase, then reduce only the demanded scalar
 * bounds.
 */
export function humanColliderPlacementMinima(
  segments: readonly IAutoMovieMotionHumanColliders.ISegment[],
  bones: IAutoMovieResolvedBones,
  selection?: IHumanColliderPlacementMinimaSelection,
): number[] {
  const names: AutoMovieHumanoidBone[] = [];
  const positions: number[] = [];
  const rotations: IAutoMovieRigidTransform["rotation"][] = [];
  const shapes: (readonly IAutoMoviePhysicalShape[])[] = [];
  for (const segment of segments) {
    const posed: IAutoMovieResolvedBone | undefined =
      bones[AutoMovieEngineBoneIndex[segment.bone as AutoMovieHumanoidBone]];
    if (posed === undefined) continue;
    const name: AutoMovieHumanoidBone = posed.bone;
    const origin: IAutoMovieVector3 = posed.worldPosition;
    const offset: number = AutoMovieEngineQuaternion.rotateVectorY(
      posed.worldRotation,
      segment.offset,
    );
    const position: number = origin.y + offset;
    const rotation: IAutoMovieRigidTransform["rotation"] =
      AutoMovieEngineQuaternion.multiply(posed.worldRotation, segment.rotation);
    names.push(name);
    positions.push(position);
    rotations.push(rotation);
    shapes.push(segment.shapes);
  }
  const result: number[] = new Array<number>(selection?.count ?? 1).fill(
    Infinity,
  );
  for (let i: number = 0; i < positions.length; i++) {
    const groups: readonly number[] | undefined =
      selection?.membership[AutoMovieEngineBoneIndex[names[i]!]];
    if (selection !== undefined && groups === undefined) continue;
    for (const shape of shapes[i]!) {
      const low: number =
        AutoMovieEnginePhysics.physicalShapeBoundsLowestFromParent(
          positions[i]!,
          rotations[i]!,
          shape,
        );
      if (groups === undefined) result[0] = Math.min(result[0]!, low);
      else
        for (const group of groups)
          result[group] = Math.min(result[group]!, low);
    }
  }
  return result;
}
