import type { IAutoMovieSubjectBox } from "@automovie/interface";

import { TOUCH } from "./TOUCH";

/**
 * A box grown by the touching distance on every side.
 */
export function growCollisionBox(
  box: IAutoMovieSubjectBox,
): IAutoMovieSubjectBox {
  return {
    min: {
      x: box.min.x - TOUCH,
      y: box.min.y - TOUCH,
      z: box.min.z - TOUCH,
    },
    max: {
      x: box.max.x + TOUCH,
      y: box.max.y + TOUCH,
      z: box.max.z + TOUCH,
    },
  };
}
