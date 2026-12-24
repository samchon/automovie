import type { PhotoPartOmissionReason } from "./PhotoPartOmissionReason";

/** A field the photo leaves open. */
export interface IPhotoPartOmission<Condition extends string = string> {
  field: string;

  /** The first check the field failed, or the name of the condition that did not hold. */
  reason: PhotoPartOmissionReason | Condition;
}
