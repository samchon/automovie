import type { IAutoMovieModel } from "@automovie/interface";

/**
 * Disjoint drawing-group provenance emitted for keyed extrusion paint zones
 * and named-face layers (#8822).
 *
 * Matches {@link IAutoMovieModel.IDrawingGroup} directly so models returned by
 * `compiler.parts.appearance` and `compiler.model.product(..., { type: "scene" })`
 * adopt band clipping and intra-part overlap exemption automatically.
 */
export type IAutoMovieRenderDrawingGroup = IAutoMovieModel.IDrawingGroup;
