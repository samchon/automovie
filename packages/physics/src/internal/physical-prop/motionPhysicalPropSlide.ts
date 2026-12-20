import type { IAutoMovieVector3 } from "@automovie/interface";

import { preparePhysicalPropSlideVector } from "./preparePhysicalPropSlideVector";

/**
 * Its velocity.
 */
export const motionPhysicalPropSlide: (
  values: readonly number[],
) => IAutoMovieVector3 =
  preparePhysicalPropSlideVector(3);
