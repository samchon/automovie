import type { IAutoMovieJointConstraint } from "@automovie/interface";

/**
 * One freedom's range, or none.
 */
export type HumanTrunkPoseLimits = NonNullable<
  IAutoMovieJointConstraint | null
>["twist"];
