import type { IRecoveryPhotoCorner } from "./IRecoveryPhotoCorner";

/** A capture reserved either for fitting or for independent validation. */
export interface IRecoveryPhotoBoard {
  /**
   * Local capture key. Duplicate captures cannot cross the validation split.
   *
   * @minLength 1
   */
  readonly capture: string;

  /**
   * Pose observations. For a training view these also constrain intrinsics.
   *
   * @minItems 4
   */
  readonly anchors: readonly IRecoveryPhotoCorner[];

  /**
   * Null for a training view. Otherwise score only these unused corners.
   *
   * @minItems 1
   */
  readonly heldOut: readonly IRecoveryPhotoCorner[] | null;
}
