import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieVector3,
} from "@automovie/interface";

import { sided } from "../social-act/sided";

/**
 * A frame at an ear that looks into the head.
 *
 * What is worn or held at the ear faces the same way: the glass of a phone, the tip of
 * an earbud. The frame rides the head.
 *
 * @param side The ear.
 * @param along Where the frame's +Z points, in the head's own axes with +Y up and +Z
 *   ahead, and +X out of this ear.
 * @param out Metres off the skin; none when absent.
 */
export function earFrame(
  side: AutoMovieHumanSide,
  along: IAutoMovieVector3,
  out?: number,
): IAutoMovieMotionFrameTargetProportional {
  const from: IAutoMovieMotionFrameTarget = {
    type: "site",
    site: sided("ear", side),
  };
  const sign: number = side === "left" ? 1 : -1;
  return {
    type: "proportional",
    of: { type: "link", link: "head" },
    axes: "of",
    x: { from, ...(out === undefined ? {} : { metres: sign * out }) },
    y: { from },
    z: { from },
    facing: {
      y: { x: -sign, y: 0, z: 0 },
      z: { x: along.x === 0 ? 0 : sign * along.x, y: along.y, z: along.z },
      exact: "y",
    },
  };
}
