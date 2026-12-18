import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import { COAT_PARTNER_COLLAR } from "./COAT_PARTNER_COLLAR";

/**
 * State a person's collar: below and before the shoulders' midpoint, facing as
 * the person faces. The acting performer's own when `entity` is absent.
 */
export function declareWardrobeCollar(
  entity?: string,
): IAutoMovieMotionFrameTarget {
  const of: { entity?: string } = entity === undefined ? {} : { entity };
  return {
    type: "offset",
    of: {
      type: "between",
      a: { type: "root", ...of },
      b: {
        type: "between",
        a: { type: "link", ...of, link: "leftUpperArm" },
        b: { type: "link", ...of, link: "rightUpperArm" },
      },
      share: 1,
      axes: "a",
    },
    transform: {
      position: COAT_PARTNER_COLLAR,
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
}
