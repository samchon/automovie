import { STATE } from "../free-flight/STATE";
import { placeMove } from "../free-flight/placeMove";
import { writeRoot } from "../free-flight/writeRoot";
import type { ILooseCase } from "./ILooseCase";

/**
 * Write place and attitude of everything that has a distance, seven numbers each: the
 * solids, a ball for each point, a capsule for each piece, and the corners, which stay in
 * the origin.
 *
 * A piece is a capsule of the length that it has without a pull, laid in the middle between
 * its two points.
 *
 * @param states Thirteen numbers for each rigid body, about its centre of mass.
 */
export function placeLooseLinks(
  { movers, carriers, solids, rigids, masses, pieces, links }: ILooseCase,
  places: Float64Array,
  states: Float64Array,
  second: number,
): Float64Array {
  const count: number = solids.length;
  const poses: Float64Array = new Float64Array(7 * links!.links.length);
  const roots: readonly Float64Array[] = rigids.map(({ shape }, rigid) => writeRoot(shape, second, states.subarray(STATE * rigid, STATE * (rigid + 1)), 1));
  for (const [solid, { rigid }] of solids.entries())
    if (rigid < 0) placeMove(movers[carriers[solid]].move, second, poses, 7 * solid);
    else poses.set(roots[rigid].subarray(0, 7), 7 * solid);
  for (let point: number = 0; point < masses.length; ++point) {
    const at: number = 7 * (count + point);
    for (let axis: number = 0; axis < 3; ++axis) poses[at + axis] = places[3 * point + axis];
    poses[at + 6] = 1;
  }
  for (let piece: number = 0; 2 * piece < pieces.length; ++piece) {
    const at: number = 7 * (count + masses.length + piece);
    const [a, b]: [number, number] = [3 * pieces[2 * piece], 3 * pieces[2 * piece + 1]];
    const way: readonly number[] = [0, 1, 2].map((axis) => places[b + axis] - places[a + axis]);
    const length: number = Math.sqrt(way[0] ** 2 + way[1] ** 2 + way[2] ** 2);
    for (let axis: number = 0; axis < 3; ++axis) poses[at + axis] = (places[a + axis] + places[b + axis]) / 2;
    // The shortest turn of the second axis into the piece. Straight down any half turn does.
    const [x, y, z]: readonly number[] = way.map((one) => one / length);
    const size: number = Math.sqrt(z * z + x * x + (1 + y) * (1 + y));
    if (size > 0) {
      poses[at + 3] = z / size;
      poses[at + 5] = -x / size;
      poses[at + 6] = (1 + y) / size;
    } else poses[at + 3] = 1;
  }
  for (let at: number = 7 * (count + masses.length + pieces.length / 2); at < poses.length; at += 7) poses[at + 6] = 1;
  return poses;
}
