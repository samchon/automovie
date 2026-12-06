import type { IAutoMoviePlacedContinuityTransformProps } from "@automovie/interface";

/** A continuity observation a placed transform carries. */
export type IObservation = Exclude<
  IAutoMoviePlacedContinuityTransformProps["observation"],
  undefined
>;
