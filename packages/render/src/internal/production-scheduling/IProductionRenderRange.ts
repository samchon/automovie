import type { IAutoMovieProductionRenderFrame } from "@automovie/interface";

import type { IProductionRangeSource } from "./IProductionRangeSource";

/**
 * One output-frame range shared by every moving deliverable's chunk.
 */
export interface IProductionRenderRange {
  /**
   * The first output frame of the range.
   */
  frameStart: number;

  /**
   * The output frame after the last one of the range.
   */
  frameEndExclusive: number;

  /**
   * The range's frames, in output order.
   */
  frames: IAutoMovieProductionRenderFrame[];

  /**
   * Every shot the range shows with its source digest, in code-unit order.
   */
  sources: IProductionRangeSource[];
}
