import type {
  IAutoMovieHumanLimbReference,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IBladeAnchor {
  /**
   * The arm's solution at the decisive pose.
   */
  reference: IAutoMovieHumanLimbReference;

  /**
   * The elbow's hint from the shoulder in the chest's frame, metres.
   */
  hint: IAutoMovieVector3;
}
