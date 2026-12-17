import type {
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanTrackKeys } from "./IHumanTrackKeys";

/**
 * An aim's authored chain and target. The weight list is admitted against the
 * bone list before preparation pairs the two.
 */
export interface IHumanAimTrackKeys extends IHumanTrackKeys {
  /** The live input aimed at. */
  input: string;

  /** The chain from its root to the bone aimed. */
  bones: readonly AutoMovieHumanoidBone[];

  /** Each bone's share of the turn the bones beyond it left, the root's 1. */
  weights: readonly number[];

  /** The aimed axis in the last bone's own frame, unit length. */
  axis: IAutoMovieVector3;

  /** The point the axis leaves from, in that frame; the origin when absent. */
  point?: IAutoMovieVector3;
}
