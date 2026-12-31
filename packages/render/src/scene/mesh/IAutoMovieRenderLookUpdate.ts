import type { IAutoMovieModel } from "@automovie/interface";

import type { AutoMovieRenderTextureResolver } from "../material/AutoMovieRenderTextureResolver";
import type { IAutoMovieRenderDrawingGroup } from "./IAutoMovieRenderDrawingGroup";
import type { IAutoMovieRenderLookDiagnostics } from "./IAutoMovieRenderLookDiagnostics";

/**
 * In-place look update applied to an existing
 * {@link IAutoMovieRenderModelInstance} without rebuilding geometry or
 * uploading vertex positions (#8822).
 */
export interface IAutoMovieRenderLookUpdate {
  /** Updated appearance model supplying the revised `materials` and `parts[].material`. */
  readonly model: IAutoMovieModel;

  /** Optional texture resolver for newly referenced or updated material maps. */
  readonly resolveTexture?: AutoMovieRenderTextureResolver;

  /**
   * Optional updated disjoint drawing-group provenance supplying per-part
   * clipped UV bands. When omitted, existing part bands stay unchanged.
   */
  readonly drawingGroups?: readonly IAutoMovieRenderDrawingGroup[];

  /** Optional deterministic counter observer for invalidation proofs. */
  readonly onDiagnostics?: (diagnostics: IAutoMovieRenderLookDiagnostics) => void;
}
