import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ITree } from "./ITree";

/**
 * A point on the bole's surface at a height, toward a horizontal direction,
 * slid sideways.
 *
 * @param tree The tree.
 * @param height Metres above the bole's foot.
 * @param toward Unit horizontal direction from the axis to the face.
 * @param aside Metres along the face, to the right of `toward`.
 * @returns The point, world metres.
 */
export function face(
  tree: ITree,
  height: number,
  toward: IAutoMovieVector3,
  aside: number,
): IAutoMovieVector3 {
  const angle: number = aside / tree.bole.radius;
  const right: IAutoMovieVector3 = { x: -toward.z, y: 0, z: toward.x };
  const out: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    AutoMovieCoreVector3.scale(toward, Math.cos(angle)),
    AutoMovieCoreVector3.scale(right, Math.sin(angle)),
  );
  return AutoMovieCoreVector3.add(
    { ...tree.bole.foot, y: tree.bole.foot.y + height },
    AutoMovieCoreVector3.scale(out, tree.bole.radius),
  );
}
