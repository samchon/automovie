import type { IPhotoFacePoint } from "./IPhotoFacePoint";
import type { IPhotoRegion } from "./IPhotoRegion";

/** The face Face Mesh found inside the requested region of a photo. */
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
   * Face Mesh's vertices in its order.
   *
   * @minItems 468
   * @maxItems 468
   */
  points: IPhotoFacePoint[];
}
