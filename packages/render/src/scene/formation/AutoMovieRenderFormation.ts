import type {
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";

import { buildInstancedFormation as buildInstancedFormationInternal } from "../../internal/formation-instancing/buildInstancedFormation";
import type { IAutoMovieRenderBuildInstancedFormationProps } from "./IAutoMovieRenderBuildInstancedFormationProps";
import type { IAutoMovieRenderFormationViewerObject } from "./IAutoMovieRenderFormationViewerObject";

/** Public operations for Auto Movie Render Formation. */
export namespace AutoMovieRenderFormation {
  /** Build one compact formation as chunked instance batches. */
  export function buildInstancedFormation(
    input: IAutoMovieRenderBuildInstancedFormationProps,
  ): IAutoMovieRenderFormationViewerObject {
    const built: IAutoMovieResult<
      IAutoMovieRenderFormationViewerObject,
      IAutoMovieConstraintError,
      null
    > = buildInstancedFormationInternal(input);
    if (built.success) return built.value;
    throw new Error(built.errors[0]!.reason);
  }

  /** Prepare all of a formation's required tiers or return their original findings. */
  export function prepareInstancedFormation(
    input: IAutoMovieRenderBuildInstancedFormationProps,
  ): IAutoMovieResult<
    IAutoMovieRenderFormationViewerObject,
    IAutoMovieConstraintError,
    null
  > {
    return buildInstancedFormationInternal(input);
  }
}
