import type {
  IAutoMovieInspectionPass,
  IAutoMovieLandmarkSet,
  IAutoMovieSemanticMask,
  IAutoMovieWholeBodyLandmark,
} from "@automovie/interface";

import type { IControlDepth } from "../delivery-verification/IControlDepth";

/** What is known of a control channel once its frames are drawn. */
export interface IControlFacts {
  /** A value for every setting of the pass. */
  readonly values: IAutoMovieInspectionPass.IValues;

  /** The palette the page reported; null or absent for colours by name. */
  readonly semanticMask?: IAutoMovieSemanticMask | null;

  /**
   * The ranges measured for the depth pass, `relative` for one of each frame,
   * or absent when the pass's settings hold for the whole channel.
   */
  readonly depth?: "relative" | IControlDepth;

  /** The points bound to skins that the pass was given. */
  readonly landmarks?: readonly IAutoMovieWholeBodyLandmark[];

  /** The subject's landmark set the page reported. */
  readonly landmarkSet?: IAutoMovieLandmarkSet;
}
