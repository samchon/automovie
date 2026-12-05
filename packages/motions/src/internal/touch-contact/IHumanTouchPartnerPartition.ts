import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

/** Separates resting-contact shapes from clearance obstacles. */
export type IHumanTouchPartnerPartition = {
  clear: IAutoMovieMotionHumanColliders.IPlaced[];
  rests: IAutoMovieMotionHumanColliders.IPlaced[];
};
