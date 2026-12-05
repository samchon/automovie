import type {
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

/**
 * A limb's endpoint bones at a film time.
 */
export interface IHumanWeaponBonesRead {
  /**
   * The endpoint bone frames.
   */
  bones: IAutoMovieResolvedBones;

  /**
   * The seeds the fits were chosen at.
   */
  seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"];
}
