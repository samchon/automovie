import type { IAutoMovieRenderFormationViewerObject } from "./IAutoMovieRenderFormationViewerObject";
import type { IBuildInstancedFormationProps } from "./internal/IBuildInstancedFormationProps";
import { buildInstancedFormation as buildInstancedFormationImplementation } from "./internal/buildInstancedFormation";

/** Public operations for Auto Movie Render Formation. */
export namespace AutoMovieRenderFormation {
  /** Build one compact formation as chunked instance batches. */
  export function buildInstancedFormation(
    input: IBuildInstancedFormationProps,
  ): IAutoMovieRenderFormationViewerObject {
    return buildInstancedFormationImplementation(input);
  }
}
