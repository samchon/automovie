import type {
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";

import { buildInstancedFormation as buildInstancedFormationInternal } from "../../internal/formation-instancing/buildInstancedFormation";
import type { IAutoMovieRenderBuildInstancedFormationProps } from "./IAutoMovieRenderBuildInstancedFormationProps";
import type { IAutoMovieRenderFormationViewerObject } from "./IAutoMovieRenderFormationViewerObject";

/** Public operations for Auto Movie Render Formation. */
export namespace AutoMovieRenderFormation {
  /**
   * Build one compact formation as chunked instance batches. A tier without its
   * model takes the nearest one, and the formation's object carries a fault.
   *
   * @throws When no tier has a model to draw.
   */
  export function buildInstancedFormation(
    input: IAutoMovieRenderBuildInstancedFormationProps,
  ): IAutoMovieRenderFormationViewerObject {
    const built: IAutoMovieResult<
      IAutoMovieRenderFormationViewerObject,
      IAutoMovieConstraintError,
      IAutoMovieRenderFormationViewerObject | null
    > = buildInstancedFormationInternal(input);
    if (built.value !== null) return built.value;
    throw new Error(built.success ? "" : built.errors[0]!.reason);
  }

  /** Prepare a formation with every finding about its tiers and cues. */
  export function prepareInstancedFormation(
    input: IAutoMovieRenderBuildInstancedFormationProps,
  ): IAutoMovieResult<
    IAutoMovieRenderFormationViewerObject,
    IAutoMovieConstraintError,
    IAutoMovieRenderFormationViewerObject | null
  > {
    return buildInstancedFormationInternal(input);
  }
}
