import type {
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";

import { buildInstancedInstanceSet as buildInstancedInstanceSetInternal } from "../../internal/formation-instancing/buildInstancedInstanceSet";
import type { IAutoMovieRenderBuildInstancedInstanceSetProps } from "./IAutoMovieRenderBuildInstancedInstanceSetProps";
import type { IAutoMovieRenderInstanceSetViewerObject } from "./IAutoMovieRenderInstanceSetViewerObject";

/** Public operations for Auto Movie Render Instance Set. */
export namespace AutoMovieRenderInstanceSet {
  /**
   * Build one non-formation crowd, vegetation, prop, facade, or ornament set.
   *
   * Matrices, colors, scales, and numeric trait attributes are regenerated from
   * compact runtime data. No slot is promoted into a scene node: a set of a
   * hundred thousand members holds one batch per chunk, prototype and LOD tier,
   * and each member costs one instance matrix rather than one object.
   *
   * A prototype is either a portable model the builder flattens or a
   * host-loaded object; passing `prototypeObjects` is what lets a registered
   * static glTF be the prototype, and it is flattened by the same rigid path a
   * portable model takes. A skinned or morphed source mesh stands at rest in the
   * instances, and the object of the set carries a fault for it. Generated prototype materials are owned and reused as white
   * instance-only variants; loaded prototype materials are borrowed and cloned
   * before whitening.
   *
   * Call `update` with the camera of each picture, since the parts of the set that are
   * drawn and their levels of detail follow from it.
   *
   * What cannot be drawn is left out, and the object of the set carries a fault for
   * each. `prepareInstancedInstanceSet` returns them too.
   *
   * @throws When no prototype has a model to draw.
   */
  export function buildInstancedInstanceSet(
    input: IAutoMovieRenderBuildInstancedInstanceSetProps,
  ): IAutoMovieRenderInstanceSetViewerObject {
    const built: IAutoMovieResult<
      IAutoMovieRenderInstanceSetViewerObject,
      IAutoMovieConstraintError,
      IAutoMovieRenderInstanceSetViewerObject | null
    > = buildInstancedInstanceSetInternal(input);
    if (built.value !== null) return built.value;
    throw new Error(built.success ? "" : built.errors[0]!.reason);
  }

  /**
   * Prepare the instance set and retain independently admitted prototypes.
   *
   * A slot whose placement cannot be drawn gets a range error. A partial result omits those
   * slots and keeps the original slot indices of the remaining instances.
   * Dispose a returned viewer object even on partial failure.
   */
  export function prepareInstancedInstanceSet(
    input: IAutoMovieRenderBuildInstancedInstanceSetProps,
  ): IAutoMovieResult<
    IAutoMovieRenderInstanceSetViewerObject,
    IAutoMovieConstraintError,
    IAutoMovieRenderInstanceSetViewerObject | null
  > {
    return buildInstancedInstanceSetInternal(input);
  }
}
