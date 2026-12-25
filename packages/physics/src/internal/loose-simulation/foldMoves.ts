import { readFoldTurn } from "./readFoldTurn";

/**
 * Read a fold and how it follows its points: both ends of the side, then the corner across from it on either side.
 *
 * @param places Three numbers for each point.
 * @param moves Receives the radians for each metre of each point, twelve numbers. All are 0 where a triangle beside
 *   the fold has no area.
 * @returns The angle in radians, as `readFold` tells it.
 * @reference Bridson, Marino and Fedkiw, Simulation of clothing with folds and wrinkles, SCA 2003, section 4: each
 *   corner turns its triangle about the side, and both ends take the opposite by where the corners lie along it.
 * @reference [Codim-IPC](https://github.com/ipc-sim/Codim-IPC): the change of a fold by its four points
 */
export function foldMoves(
  places: Float64Array,
  a: number,
  b: number,
  c: number,
  d: number,
  moves: Float64Array,
): number {
  const x: number = places[3 * a];
  const y: number = places[3 * a + 1];
  const z: number = places[3 * a + 2];
  const ex: number = places[3 * b] - x;
  const ey: number = places[3 * b + 1] - y;
  const ez: number = places[3 * b + 2] - z;
  const cx: number = places[3 * c] - x;
  const cy: number = places[3 * c + 1] - y;
  const cz: number = places[3 * c + 2] - z;
  const dx: number = places[3 * d] - x;
  const dy: number = places[3 * d + 1] - y;
  const dz: number = places[3 * d + 2] - z;
  const px: number = ey * cz - ez * cy;
  const py: number = ez * cx - ex * cz;
  const pz: number = ex * cy - ey * cx;
  const qx: number = dy * ez - dz * ey;
  const qy: number = dz * ex - dx * ez;
  const qz: number = dx * ey - dy * ex;
  const angle: number = readFoldTurn(px, py, pz, qx, qy, qz, ex, ey, ez);
  const long: number = ex * ex + ey * ey + ez * ez;
  const near: number = px * px + py * py + pz * pz;
  const far: number = qx * qx + qy * qy + qz * qz;
  if (!(long > 0 && near > 0 && far > 0)) {
    moves.fill(0);
    return Number.isFinite(angle) ? angle : 0;
  }
  const size: number = Math.sqrt(long);
  moves[6] = (-px * size) / near;
  moves[7] = (-py * size) / near;
  moves[8] = (-pz * size) / near;
  moves[9] = (-qx * size) / far;
  moves[10] = (-qy * size) / far;
  moves[11] = (-qz * size) / far;
  /** Where each corner lies along the side. */
  const one: number = (cx * ex + cy * ey + cz * ez) / long;
  const other: number = (dx * ex + dy * ey + dz * ez) / long;
  for (let axis: number = 0; axis < 3; ++axis) {
    moves[axis] = -(1 - one) * moves[6 + axis] - (1 - other) * moves[9 + axis];
    moves[3 + axis] = -one * moves[6 + axis] - other * moves[9 + axis];
  }
  return angle;
}
