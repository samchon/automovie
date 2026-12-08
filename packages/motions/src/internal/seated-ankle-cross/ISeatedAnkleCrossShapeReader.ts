import type {
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { ISeatedAnkleCrossShape } from "./ISeatedAnkleCrossShape";

/**
 * Read posed leg colliders and keep their shapes indexed by stable slot.
 */
export interface ISeatedAnkleCrossShapeReader {
  /**
   * The placed colliders, each with its world bounds, from posed bone frames.
   */
  read: (frames: IAutoMovieResolvedBones) => ISeatedAnkleCrossShape[];

  /**
   * Every collider the reader can read, by `ISeatedAnkleCrossShape.slot`.
   */
  shapes: readonly IAutoMoviePhysicalShape[];
}
