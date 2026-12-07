import type { IBuildInstancedFormationProps } from "../internal/formation-instancing/IBuildInstancedFormationProps";
import { buildInstancedFormation as buildInstancedFormationInternal } from "../internal/formation-instancing/buildInstancedFormation";
import type { IAutoMovieRenderFormationViewerObject } from "./IAutoMovieRenderFormationViewerObject";

/** Public operations for Auto Movie Render Formation. */
export namespace AutoMovieRenderFormation {
  /** Build one compact formation as chunked instance batches. */
  export function buildInstancedFormation(
    input: IBuildInstancedFormationProps,
  ): IAutoMovieRenderFormationViewerObject {
    return buildInstancedFormationInternal(input);
  }
}
