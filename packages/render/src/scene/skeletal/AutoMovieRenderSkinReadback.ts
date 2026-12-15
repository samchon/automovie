import { prepareSkinReadback } from "../../internal/skeletal-pose/prepareSkinReadback";
import type { IAutoMovieRenderModelObject } from "../mesh/IAutoMovieRenderModelObject";
import type { IAutoMovieRenderSkinReadback } from "./IAutoMovieRenderSkinReadback";

/** Inspect posed positions and normals produced by the skinning vertex shader. */
export namespace AutoMovieRenderSkinReadback {
  /**
   * Borrow the model's geometry, skeletons and live morph weights.
   *
   * Prepare again when replacing parts. Dispose before retiring the model.
   */
  export function prepare(
    model: IAutoMovieRenderModelObject,
  ): IAutoMovieRenderSkinReadback {
    return prepareSkinReadback(model);
  }
}
