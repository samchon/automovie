import { FRAME } from "./FRAME";

/**
 * Add a force at a place to a link, with its moment about the origin of the link.
 *
 * @param frames Frames of the links.
 * @param out Six numbers for each link.
 */
export function addWrench(
  frames: Float64Array,
  link: number,
  place: ArrayLike<number>,
  force: ArrayLike<number>,
  out: Float64Array,
): void {
  const [x, y, z]: [number, number, number] = [
    place[0] - frames[FRAME * link],
    place[1] - frames[FRAME * link + 1],
    place[2] - frames[FRAME * link + 2],
  ];
  const at: number = 6 * link;
  out[at] += force[0];
  out[at + 1] += force[1];
  out[at + 2] += force[2];
  out[at + 3] += y * force[2] - z * force[1];
  out[at + 4] += z * force[0] - x * force[2];
  out[at + 5] += x * force[1] - y * force[0];
}
