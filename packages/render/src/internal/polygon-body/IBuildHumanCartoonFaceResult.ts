import type * as THREE from "three";

import type { AutoMovieRenderHumanCartoon } from "../../scene/skeletal/AutoMovieRenderHumanCartoon";

/** One cartoon face that keeps its marks, geometries and materials. */
export interface IBuildHumanCartoonFaceResult {
  /**
   * Add once to the polygon head's already posed group.
   */
  object: THREE.Group;

  /**
   * Requested fields of the last placement that this cartoon does not draw.
   */
  unsupported: readonly string[];

  /**
   * Write the marks that a new expression or head pose changes.
   *
   * @throws {Error} On an invalid expression, before any mark changes.
   */
  place: (
    expression: AutoMovieRenderHumanCartoon.IExpression | undefined,
    pose: AutoMovieRenderHumanCartoon.IHeadPose | undefined,
  ) => void;

  /**
   * Release every created geometry and material.
   */
  dispose: () => void;
}
