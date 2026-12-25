import type { IAutoMovieRecoveryMapPose } from "@automovie/interface";

import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import type { IRecoveryMapCameraBlock } from "./IRecoveryMapCameraBlock";
import { createRecoveryMapTangent } from "./createRecoveryMapTangent";
import { differentiateRecoveryMapTangent } from "./differentiateRecoveryMapTangent";

/**
 * Differentiate the position of every camera that keeps its distance by its two
 * unknowns. Every other camera has `null`.
 */
export function differentiateRecoveryMapCameras(
  layout: readonly IRecoveryMapCameraBlock[],
  poses: readonly IAutoMovieRecoveryMapPose[],
): ([number, number, number][] | null)[] {
  return layout.map((
    block: IRecoveryMapCameraBlock,
    view: number,
  ): [number, number, number][] | null => {
    if (block.freedom !== "direction") return null;
    const translation: [number, number, number] = poses[view]!.translation;
    const tangent: [number, number, number][] | null =
      differentiateRecoveryMapTangent(translation, createRecoveryMapTangent(translation));
    if (tangent === null)
      throw new RecoverySolverRefusal("nonfinite", "camera-map-chart: nonrepresentable seed differential");
    return tangent;
  });
}
