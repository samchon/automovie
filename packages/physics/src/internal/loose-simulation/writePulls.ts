import type { ILooseCase } from "./ILooseCase";
import type { ILooseSystem } from "./ILooseSystem";
import { addBlock } from "./addBlock";
import { addForce } from "./addForce";
import { crossPart } from "./crossPart";

/**
 * Write what the pieces of cords pull, and that each keeps its length.
 *
 * A piece that is taut resists a turn by its pull over its length. This part keeps light
 * points between heavy ones stable. A piece that is pressed gets none, since it would push
 * the system away from its answer.
 *
 * @param lengths Metres of each piece without a pull at the end of the step.
 * @reference Tournier, Nesme, Gilles and Faure, Stable constrained dynamics, ACM TOG 34(4),
 *   2015, section 4: the geometric stiffness.
 */
export function writePulls(
  { pieces, gives }: ILooseCase,
  system: ILooseSystem,
  places: Float64Array,
  lengths: Float64Array,
  pulls: Float64Array,
): void {
  const { points, pulls: nodes, forces, right, elimination: { starts } } = system;
  for (let piece: number = 0; piece < lengths.length; ++piece) {
    const [a, b]: [number, number] = [pieces[2 * piece], pieces[2 * piece + 1]];
    const way: [number, number, number] = [places[3 * b] - places[3 * a], places[3 * b + 1] - places[3 * a + 1], places[3 * b + 2] - places[3 * a + 2]];
    const length: number = Math.sqrt(way[0] * way[0] + way[1] * way[1] + way[2] * way[2]);
    const along: readonly number[] = way.map((one) => one / length);
    const give: number = gives[piece] * lengths[piece];
    const node: number = nodes[piece];
    // Between two led points only a piece that gives has a known pull.
    if (node < 0) pulls[piece] = give > 0 ? (length - lengths[piece]) / give : 0;
    const pull: number = pulls[piece];
    addForce(forces, a, along, pull);
    addForce(forces, b, along, -pull);
    if (node < 0) continue;
    if (pull > 0) {
      const across: readonly number[] = crossPart(along[0], along[1], along[2]);
      const stiff: number = pull / length;
      addBlock(system, points[a], points[a], across, stiff);
      addBlock(system, points[b], points[b], across, stiff);
      addBlock(system, points[a], points[b], across, -stiff);
      addBlock(system, points[b], points[a], across, -stiff);
    }
    addBlock(system, node, points[a], along, -1);
    addBlock(system, node, points[b], along, 1);
    addBlock(system, points[a], node, along, -1);
    addBlock(system, points[b], node, along, 1);
    addBlock(system, node, node, [1], -give);
    right[starts[node]] -= length - lengths[piece] - give * pull;
  }
}
