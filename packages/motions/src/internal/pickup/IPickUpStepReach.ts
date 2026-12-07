import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A wrist centre and its permitted shoulder distance, world metres.
 */
export type IPickUpStepReach = readonly [point: IAutoMovieVector3, reach: number];
