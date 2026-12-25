import type {
  IAutoMovieInspectionPass,
  IAutoMovieLandmarkSet,
  IAutoMovieMaskColor,
  IAutoMovieSemanticMask,
} from "@automovie/interface";

import type { IControlDepth } from "../delivery-verification/IControlDepth";

/** What is known of a control channel once its frames are drawn. */
export interface IControlFacts {
  /** A value for every setting of the pass. */
  readonly values: IAutoMovieInspectionPass.IValues;

  /** The palette the page reported; null or absent for colours by name. */
  readonly semanticMask?: IAutoMovieSemanticMask | null;

  /** The colours by name that the page reported, where it reported no palette. */
  readonly maskColors?: readonly IAutoMovieMaskColor[];

  /**
   * The ranges measured for the depth pass, `relative` for one of each frame,
   * or absent when the pass's settings hold for the whole channel.
   */
  readonly depth?: "relative" | IControlDepth;

  /** The landmark set that the page drew. */
  readonly landmarkSet?: IAutoMovieLandmarkSet;
}
