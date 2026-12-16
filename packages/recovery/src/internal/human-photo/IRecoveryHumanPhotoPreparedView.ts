import type { IRecoveryHumanPhotoMark } from "./IRecoveryHumanPhotoMark";

/** One admitted photo's readings in pixels and its reference scale. */
export interface IRecoveryHumanPhotoPreparedView {
  /** Every measure the photo marks, in heights, inseam and widths order. */
  marks: IRecoveryHumanPhotoMark[];

  /** The stature's mark, the vertex-to-floor span, when the photo has both. */
  span: IRecoveryHumanPhotoMark | null;

  /** Millimetres per pixel from the photo's reference, finite and positive. */
  reference: number | null;
}
