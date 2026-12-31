import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Read the turn from one direction to another about an axis at right angles to both, radians.
 *
 * None of the three has to be of a unit length. Without an axis the turn is no number.
 *
 * @param px First direction.
 * @param qx Second direction.
 * @param ex The axis, which is the side of a fold.
 */
export function readFoldTurn(
  px: number,
  py: number,
  pz: number,
  qx: number,
  qy: number,
  qz: number,
  ex: number,
  ey: number,
  ez: number,
): number {
  return AutoMovieGeometryMath.atan2(
    ((py * qz - pz * qy) * ex + (pz * qx - px * qz) * ey + (px * qy - py * qx) * ez) / Math.sqrt(ex * ex + ey * ey + ez * ez),
    px * qx + py * qy + pz * qz,
  );
}
