import type { IInspectionFrameRay } from "./IInspectionFrameRay";

/** The camera ray that ends on one tracked point. */
export interface ITrackRay {
  /** The tracked point's position in the request. */
  readonly index: number;

  /** The frame ray through the point, from the near plane. */
  readonly ray: IInspectionFrameRay;

  /**
   * Travel within which a surface hides the point, in metres. A surface closer
   * to the point than single precision separates is the point's own.
   */
  readonly travel: number;

  /** Whether the ray meets a box, given by its low and high corners. */
  readonly meets: (low: readonly number[], high: readonly number[]) => boolean;
}
