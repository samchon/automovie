import type { ILooseCase } from "./ILooseCase";
import type { ILooseLate } from "./ILooseLate";
import type { ILooseSystem } from "./ILooseSystem";
import { addBlock } from "./addBlock";
import { addDiagonal } from "./addDiagonal";
import { addForce } from "./addForce";
import { crossPart } from "./crossPart";

/**
 * Write what the pieces of cords pull, and that each keeps its length.
 *
 * A piece that is taut resists a turn by its pull over its length. This part keeps light
 * points between heavy ones stable. A piece that is pressed gets none, since it would push
 * the system away from its answer.
 *
 * Where the stress runs ahead by `t` over the time `h` of the rate, the piece answers
 * `(1 + t / h) e - (t / h) e_old`. Divided by `1 + t / h` it is a piece that gives less and whose
 * length without a pull follows it.
 *
 * @param lengths Metres of each piece without a pull at the end of the step.
 * @param late The strains from which the rates count.
 * @reference Tournier, Nesme, Gilles and Faure, Stable constrained dynamics, ACM TOG 34(4),
 *   2015, section 4: the geometric stiffness.
 */
export function writePulls(
  { pieces, gives, owners, rest, ties, lengths: declared }: ILooseCase,
  system: ILooseSystem,
  places: Float64Array,
  lengths: Float64Array,
  pulls: Float64Array,
  late: ILooseLate,
  compliance: number,
): void {
  const { points, pulls: nodes, forces, right, elimination: { starts } } = system;
  const held: boolean = ties.length > 1 ||
    system.holds.some((node) => node >= 0);
  /** From the first point of a piece to the second, then its direction. One list serves all pieces. */
  const way: [number, number, number] = [0, 0, 0];
  for (let piece: number = 0; piece < lengths.length; ++piece) {
    const a: number = pieces[2 * piece];
    const b: number = pieces[2 * piece + 1];
    for (let axis: number = 0; axis < 3; ++axis)
      way[axis] = places[3 * b + axis] - places[3 * a + axis];
    const length: number = Math.sqrt(
      way[0] * way[0] + way[1] * way[1] + way[2] * way[2],
    );
    // Coincident starting points separate along the rest segment.
    if (length === 0)
      for (let axis: number = 0; axis < 3; ++axis)
        way[axis] = rest[3 * b + axis] - rest[3 * a + axis];
    const scale: number = length || declared[piece];
    for (let axis: number = 0; axis < 3; ++axis) way[axis] /= scale;
    const own: number = gives[piece] * lengths[piece];
    const share: number = own > 0 ? late.shares[owners[a]] : 0;
    // A straight chain with both ends pinned has a redundant axial row.
    // Share a square-root-roundoff fraction of the contact compliance over its pieces.
    const give: number = own > 0
      ? own / (1 + share)
      : held
        ? (Math.sqrt(Number.EPSILON) * compliance) / lengths.length
        : 0;
    const miss: number = length -
      lengths[piece] -
      (share /
      (1 +
      share)) * late.pieces[piece];
    const node: number = nodes[piece];
    // Between two led points only a piece that gives has a known pull.
    if (node < 0) pulls[piece] = own > 0 ? miss / give : 0;
    const pull: number = pulls[piece];
    addForce(forces, a, way, pull);
    addForce(forces, b, way, -pull);
    if (node < 0) continue;
    if (pull > 0 && length > 0) {
      const across: readonly number[] = crossPart(way[0], way[1], way[2]);
      const stiff: number = pull / length;
      addBlock(system, points[a], points[a], across, stiff);
      addBlock(system, points[b], points[b], across, stiff);
      addBlock(system, points[a], points[b], across, -stiff);
      addBlock(system, points[b], points[a], across, -stiff);
    }
    addBlock(system, node, points[a], way, -1);
    addBlock(system, node, points[b], way, 1);
    addBlock(system, points[a], node, way, -1);
    addBlock(system, points[b], node, way, 1);
    addDiagonal(system, node, 0, -give);
    right[starts[node]] -= miss - give * pull;
  }
}
