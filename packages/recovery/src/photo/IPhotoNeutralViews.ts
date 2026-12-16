import type { IPhotoRegion } from "./runtime";

/** Extra frontal portraits confirmed to show the same person and neutral expression. */
export interface IPhotoNeutralViews {
  /**
   * Distinct additional photos in descending preference.
   *
   * @minItems 1
   */
  views: readonly IPhotoNeutralViews.IView[];
  /**
   * Maximum spread in millimetres for each shared estimate, including cheek width.
   *
   * @minimum 0
   */
  tolerance: number;
}

export namespace IPhotoNeutralViews {
  export interface IView {
    /** Zero-based front photo index. */
    index: number;
    region: IPhotoRegion;
  }
}
