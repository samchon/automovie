import type { IBearing } from "./IBearing";

/**
 * Find the unit force of a contact that goes farthest along a direction.
 *
 * The friction cone is round and stays round: the direction itself where the
 * cone holds it, else the side of the cone nearest to it.
 *
 * @param out Receives the force.
 * @returns How far the force goes along the direction.
 */
export function farthestForce(
  { normal, tangent, cosine, sine, reach }: IBearing,
  x: number,
  y: number,
  z: number,
  out: Float64Array,
): number {
  const along: number = x * normal.x + y * normal.y + z * normal.z;
  if (reach === "line") {
    const sign: number = along < 0 ? -1 : 1;
    out[0] = sign * normal.x;
    out[1] = sign * normal.y;
    out[2] = sign * normal.z;
    return Math.abs(along);
  }
  const length: number = Math.sqrt(x * x + y * y + z * z);
  if (length > 0 && (reach === "space" || along >= cosine * length)) {
    out[0] = x / length;
    out[1] = y / length;
    out[2] = z / length;
    return length;
  }
  const sideX: number = x - along * normal.x;
  const sideY: number = y - along * normal.y;
  const sideZ: number = z - along * normal.z;
  const side: number = Math.sqrt(sideX * sideX + sideY * sideY + sideZ * sideZ);
  // Straight against the normal every side of the cone is as good.
  const share: number = side > 0 ? sine / side : 0;
  const rest: number = side > 0 ? 0 : sine;
  out[0] = cosine * normal.x + share * sideX + rest * tangent.x;
  out[1] = cosine * normal.y + share * sideY + rest * tangent.y;
  out[2] = cosine * normal.z + share * sideZ + rest * tangent.z;
  return cosine * along + sine * side;
}
