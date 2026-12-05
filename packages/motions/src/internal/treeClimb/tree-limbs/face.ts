import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ITree as ITreeLimbsTree } from "./ITree";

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
  tree: ITreeLimbsTree,
  height: number,
  toward: IAutoMovieVector3,
  aside: number,
): IAutoMovieVector3 {
  const angle: number = aside / tree.bole.radius;
  const right: IAutoMovieVector3 = { x: -toward.z, y: 0, z: toward.x };
  const out: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.scale(toward, Math.cos(angle)),
    AutoMovieEngineVector3.scale(right, Math.sin(angle)),
  );
  return AutoMovieEngineVector3.add(
    { ...tree.bole.foot, y: tree.bole.foot.y + height },
    AutoMovieEngineVector3.scale(out, tree.bole.radius),
  );
}
