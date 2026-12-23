import type { IPhotoPartEstimate } from "./IPhotoPartEstimate";
import type { IPhotoPartOmission } from "./IPhotoPartOmission";
import type { IPhotoPartPose } from "./IPhotoPartPose";
import type { IPhotoPartScale } from "./IPhotoPartScale";

/** What one photo says about a rigid part. */
export interface IPhotoPartFit<Condition extends string = string> {
  /** Null when the supplied scale is invalid, or without one when the known length is not seen. */
  scale: IPhotoPartScale | null;

  /** Null when the visible known points span no volume. */
  pose: IPhotoPartPose | null;

  /** Widest gap of each condition in its unit, or null when a point is missing. */
  conditions: Record<Condition, number | null>;

  /** Measured fields in the order of the part. */
  estimates: IPhotoPartEstimate[];

  /** Fields the photo does not show, in the order of the part. */
  omissions: IPhotoPartOmission<Condition>[];
}
