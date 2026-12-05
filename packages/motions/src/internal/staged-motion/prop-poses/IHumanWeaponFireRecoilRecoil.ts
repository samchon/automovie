import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * The muzzle rise.
 */
/**
 * The bore, the rise's axis and the turning hand.
 */
export interface IHumanWeaponFireRecoilRecoil {
  /**
   * The bore in the world, unit.
   */
  bore: IAutoMovieVector3;

  /**
   * The axis the muzzle rises about, unit.
   */
  about: IAutoMovieVector3;

  /**
   * The hand's rotation at a ratio, clamped at the rise.
   * Parameter ratio: The shot's ratio.
   * Returns: The hand's world rotation.
   */
  turned(ratio: number): IAutoMovieQuaternion;
}
