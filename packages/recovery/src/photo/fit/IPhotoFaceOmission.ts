import type { PhotoFaceOmissionReason } from "./PhotoFaceOmissionReason";

/** A head field the portrait left at its baseline value. */
export interface IPhotoFaceOmission {
  /** Head-relative field path, as in IPhotoFaceEstimate. */
  field: string;
  reason: PhotoFaceOmissionReason;
}
