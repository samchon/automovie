import { FRAME } from "../influence/FRAME";
import { readMoveFrame } from "../influence/readMoveFrame";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightTouch } from "./IFlightTouch";

/** Share of its length by which a direction may miss the normal of a face, from the error of a distance. */
const FACE: number = 1 / 1_048_576;

/**
 * List the edges of the even face on which a solid is touched.
 *
 * @returns Both ends of each edge in the world, six numbers each, or `null` when the touch
 *   lies on no even face, such as on an edge, on a round part or on a surface of triangles.
 */
export function listFaceEdges(
  { links, solids }: IFlightCase,
  { solid, second, normal: [nx, ny, nz] }: IFlightTouch,
): Float64Array | null {
  const out: number[] = [];
  const own = solids[solid].solid;
  if (own.kind === "terrain") {
    const { rule, boundary, holes } = own.ground;
    if (rule.kind !== "constant" && rule.kind !== "plane") return null;
    const [height, x, z]: readonly number[] = rule.kind === "constant"
      ? [rule.value, 0, 0]
      : [rule.originHeight, rule.slopeX, rule.slopeZ];
    const steep: number = Math.sqrt(1 + x * x + z * z);
    if (1 - (ny - x * nx - z * nz) / steep > FACE) return null;
    for (const ring of [boundary, ...holes])
      for (const [index, from] of ring.entries())
        for (const point of [from, ring[(index + 1) % ring.length]])
          out.push(point.x, height + x * point.x + z * point.z, point.z);
    return Float64Array.from(out);
  }
  const core = links!.cores[solid + 1][0];
  if (!core) return null;
  const frame: Float64Array = new Float64Array(FRAME);
  readMoveFrame(solids[solid], second, frame, 0);
  const turn = (
    x: number,
    y: number,
    z: number,
  ): readonly [number, number, number] =>
    [0, 1, 2].map(
      (row) => frame[3 + 3 * row] * x + frame[4 + 3 * row] * y + frame[5 + 3 * row] * z,
    ) as [number, number, number];
  for (let face: number = 0; face + 1 < core.starts.length; ++face) {
    const [x, y, z] = turn(
      core.faces[4 * face],
      core.faces[4 * face + 1],
      core.faces[4 * face + 2],
    );
    if (1 - (x * nx + y * ny + z * nz) > FACE) continue;
    const loop: Int32Array = core.loops.subarray(
      core.starts[face],
      core.starts[face + 1],
    );
    for (const [index, from] of loop.entries())
      for (const vertex of [from, loop[(index + 1) % loop.length]]) {
        const place: readonly [number, number, number] = turn(
          core.vertices[3 * vertex],
          core.vertices[3 * vertex + 1],
          core.vertices[3 * vertex + 2],
        );
        for (let axis: number = 0; axis < 3; ++axis)
          out.push(frame[axis] + place[axis]);
      }
    return Float64Array.from(out);
  }
  return null;
}
