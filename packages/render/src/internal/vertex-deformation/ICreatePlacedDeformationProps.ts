import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import type { IVertexDeformation } from "./IVertexDeformation";

/** The GLSL and live cells of one deformation of the rest vertex. */
export interface ICreatePlacedDeformationProps {
  /** Key of the shader text; equal keys must mean equal text. */
  readonly key: string;

  /** Cells the declarations name. */
  readonly uniforms: IAutoMovieRenderMaterialShaderSource["uniforms"];

  /** Uniforms, attributes and functions, placed just before `main`. */
  readonly declarations: string;

  /**
   * Statements at the start of `main`, evaluated once and visible to both
   * `normal` and `position`. A depth program has no normal stage, so
   * `position` may use nothing that `normal` declares.
   */
  readonly prepare: string;

  /** Statements that turn `objectNormal`, and `objectTangent` if it is used. */
  readonly normal: string;

  /** Statements that move `transformed`. */
  readonly position: string;

  /** See `IVertexDeformation.bounded`. */
  readonly bounded: boolean;

  /** Optional explicit deformation kind carried on the produced descriptor. */
  readonly kind?: IVertexDeformation["kind"];
}
