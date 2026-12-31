import { placeMove } from "../free-flight/placeMove";
import type { ILooseCase } from "./ILooseCase";
import { readFrameTurn } from "./readFrameTurn";
import { readRigidFrame } from "./readRigidFrame";
import { writeRoots } from "./writeRoots";

/**
 * Write place and attitude of everything that has a distance, seven numbers each: the
 * solids, a ball for each point, a capsule for each piece, and the corners, which stay in
 * the origin.
 *
 * A piece is a capsule of the length that it has without a pull, laid in the middle between
 * its two points.
 *
 * @param states Thirteen numbers for each rigid body, about its centre of mass.
 * @param roots The root of each of them at this second. Absent, they are written here.
 */
export function placeLooseLinks(
  one: ILooseCase,
  places: Float64Array,
  states: Float64Array,
  second: number,
  roots: readonly Float64Array[] = writeRoots(one.rigids, states, second),
): Float64Array {
  const { movers, carriers, solids, masses, pieces, links } = one;
  const count: number = solids.length;
  const poses: Float64Array = new Float64Array(7 * links!.links.length);
  for (const [solid, { rigid, shift }] of solids.entries())
    if (rigid < 0)
      placeMove(movers[carriers[solid]].move, second, poses, 7 * solid);
    else if (shift < 0) poses.set(roots[rigid].subarray(0, 7), 7 * solid);
    else {
      const frame: Float64Array = readRigidFrame(
        one,
        states,
        rigid,
        second,
        shift,
        "right",
        roots[rigid],
      );
      poses.set(
        [frame[0], frame[1], frame[2], ...readFrameTurn(frame)],
        7 * solid,
      );
    }
  for (let point: number = 0; point < masses.length; ++point) {
    const at: number = 7 * (count + point);
    const p: number = 3 * point;
    poses[at] = places[p]!;
    poses[at + 1] = places[p + 1]!;
    poses[at + 2] = places[p + 2]!;
    poses[at + 6] = 1;
  }
  for (let piece: number = 0; 2 * piece < pieces.length; ++piece) {
    const at: number = 7 * (count + masses.length + piece);
    const a: number = 3 * pieces[2 * piece]!;
    const b: number = 3 * pieces[2 * piece + 1]!;
    const wx: number = places[b]! - places[a]!;
    const wy: number = places[b + 1]! - places[a + 1]!;
    const wz: number = places[b + 2]! - places[a + 2]!;
    const length: number = Math.sqrt(wx * wx + wy * wy + wz * wz);
    poses[at] = (places[a]! + places[b]!) / 2;
    poses[at + 1] = (places[a + 1]! + places[b + 1]!) / 2;
    poses[at + 2] = (places[a + 2]! + places[b + 2]!) / 2;
    // The shortest turn of the second axis into the piece. Straight down any half turn does.
    const x: number = wx / length;
    const y: number = wy / length;
    const z: number = wz / length;
    const size: number = Math.sqrt(z * z + x * x + (1 + y) * (1 + y));
    if (size > 0) {
      poses[at + 3] = z / size;
      poses[at + 5] = -x / size;
      poses[at + 6] = (1 + y) / size;
    } else poses[at + 3] = 1;
  }
  for (
    let at: number = 7 *
    (count +
    masses.length +
    pieces.length / 2);
    at < poses.length;
    at += 7
  )
    poses[at +
    6] = 1;
  return poses;
}
