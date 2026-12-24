import type { IAutoMovieRigSolid } from "@automovie/interface";

import { readPoint } from "../influence/readPoint";
import { multiplyTurns } from "./multiplyTurns";
import { readFrameTurn } from "./readFrameTurn";

/** Read a solid of a link in the axes of what carries that link. A ground has no place in a link and stays as it is. */
export function placeSolid(
  frame: Float64Array,
  solid: IAutoMovieRigSolid,
): IAutoMovieRigSolid {
  if (solid.kind === "terrain") return solid;
  const { position, rotation } = solid.transform;
  const [px, py, pz] = readPoint(frame, 0, position);
  const [x, y, z, w] = multiplyTurns(readFrameTurn(frame), [
    rotation.x,
    rotation.y,
    rotation.z,
    rotation.w,
  ]);
  return {
    ...solid,
    transform: { position: { x: px, y: py, z: pz }, rotation: { x, y, z, w } },
  };
}
