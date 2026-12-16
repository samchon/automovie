import { IAutoMovieMaterial } from "@automovie/interface";

/**
 * Typed input of `createAutoMovieStickman`: identity, three metre dimensions and the one material every part wears.
 *
 * Height sets the bone offsets and most part dimensions; `headRadius` and `limbRadius` set thickness independently and raise the torso and limb lengths when a thick head or limb needs room. The producer refuses a dimension outside its documented inclusive range.
 */
export interface IAutoMovieStickmanProps {
  /** Non-blank model id, also used as the skeleton id that poses and motions cite. */
  id: string;

  /**
   * Standing height in metres, from 0.5 through 3.
   *
   * @minimum 0.5
   * @maximum 3
   */
  height: number;

  /**
   * Head sphere radius in metres, from 0.05 through 0.5.
   *
   * @minimum 0.05
   * @maximum 0.5
   */
  headRadius: number;

  /**
   * Upper-arm and shin capsule radius in metres, from 0.01 through 0.25; other limbs scale from it.
   *
   * @minimum 0.01
   * @maximum 0.25
   */
  limbRadius: number;

  /** Material every part references; the returned model adopts this record by reference as its only material. */
  material: IAutoMovieMaterial;
}
