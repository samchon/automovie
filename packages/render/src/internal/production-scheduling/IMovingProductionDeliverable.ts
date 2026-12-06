import type { IAutoMovieProductionDeliverable } from "@automovie/interface";

/**
 * A deliverable that renders moving images, the only kind with chunks.
 */
export type IMovingProductionDeliverable = IAutoMovieProductionDeliverable & {
  kind: "feature" | "guide-pass";
};
