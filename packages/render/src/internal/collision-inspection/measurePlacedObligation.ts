import type { IAutoMovieCompilerInspection } from "@automovie/interface";
import { type Matrix4, type Object3D } from "three";

import type { ICollisionCheckInput } from "./ICollisionCheckInput";
import type { IPlacedObligation } from "./IPlacedObligation";
import { checked } from "./checked";
import { measureContact } from "./measureContact";
import { measureContinuity } from "./measureContinuity";
import { nativeContact } from "./nativeContact";

/**
 * Measure one placed obligation with Engine's canonical predicates.
 *
 * A raw track reports its prepared clip findings. A native support or grip
 * reads the displayed world matrices of its nodes, which the host settled, and
 * a node outside `scene` or with a non-affine matrix leaves the relation
 * unsupported. A measured relation's witness carries the observed point and
 * each measure with its limit and unit; a continuous step's witness also
 * carries its film interval.
 *
 * @param scene The settled scene that owns the native nodes.
 * @param matrices A request-local index of displayed matrices, shared across
 *   obligations.
 * @param input The obligation's observations and limits.
 * @returns The measured violations and witness, or the coverage reason.
 */
export function measurePlacedObligation(
  scene: Object3D,
  matrices: Map<Object3D, Matrix4 | undefined>,
  input: ICollisionCheckInput,
  inspection: IAutoMovieCompilerInspection,
): IPlacedObligation {
  if (input.kind === "track")
    return input.violations === undefined
      ? {
          success: false,
          type: "unsupported",
          code: "no-source-admission",
          reason: "No raw source clip admission was supplied.",
        }
      : checked(input.violations);
  if (input.kind === "scene-support" || input.kind === "scene-grip")
    return measureContact(nativeContact(scene, matrices, input), inspection);
  if (input.kind === "support" || input.kind === "grip")
    return measureContact(input, inspection);
  return measureContinuity(input, inspection);
}
