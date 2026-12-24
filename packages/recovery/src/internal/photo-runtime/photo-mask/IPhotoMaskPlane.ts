import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** The plane in which the marked thing is measured, in the frame and unit of the subject. */
export interface IPhotoMaskPlane {
  /** Any point of the plane, such as the middle of the marked thing. */
  readonly point: Readonly<AutoMovieVector3Tuple>;

  /** Direction of the width. Its length does not matter. */
  readonly right: Readonly<AutoMovieVector3Tuple>;

  /** Direction of the height. Only its part square to `right` counts. */
  readonly up: Readonly<AutoMovieVector3Tuple>;
}
