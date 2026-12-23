import type { IPhotoFacePoint } from "./IPhotoFacePoint";
import type { IPhotoRegion } from "./IPhotoRegion";

/** The face a detector found inside the requested region of a photo. */
export interface IPhotoFace {
  /** The region the detectors read. */
  region: IPhotoRegion;

  /**
   * Photo columns per detector column across the region: 1 at native
   * resolution, more when the pixel budget shrank the crop.
   *
   * @minimum 1
   */
  scaleX: number;

  /**
   * Photo rows per detector row across the region.
   *
   * @minimum 1
   */
  scaleY: number;

  /**
   * The detector's vertices in its order: 468 for Face Mesh, or 478 with
   * refined eyes and lips. A portrait fit reads those indexes.
   */
  points: IPhotoFacePoint[];
}
