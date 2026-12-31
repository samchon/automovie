import type {
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";

import { FRAME } from "./FRAME";
import type { ISolidFaces } from "./ISolidFaces";
import type { ISolidShown } from "./ISolidShown";
import { listSolidFaces } from "./listSolidFaces";
import { turnVector } from "./turnVector";
import { writeStillFrame } from "./writeStillFrame";

/**
 * Measure the extents of a solid and the area that it shows along its own axes. Its volume is not asked.
 *
 * A ground never moves and nothing streams around it, so it gives `null`.
 *
 * @param faces Its triangles where they are known already.
 */
export function showSolid(
  solid: IAutoMovieRigSolid,
  faces?: ISolidFaces,
): ISolidShown | null {
  if (solid.kind === "terrain") return null;
  const frame: Float64Array = new Float64Array(FRAME);
  writeStillFrame(solid.transform, frame, 0);
  const show = (
    half: readonly [number, number, number],
    shown: readonly [number, number, number],
    middle: readonly [number, number, number] = [0, 0, 0],
  ): ISolidShown => ({
    frame,
    axes: [
      toVector(turnVector(frame, { x: 1, y: 0, z: 0 }, 1)),
      toVector(turnVector(frame, { x: 0, y: 1, z: 0 }, 1)),
      toVector(turnVector(frame, { x: 0, y: 0, z: 1 }, 1)),
    ],
    half,
    shown,
    middle,
  });

  if (solid.kind === "sphere") {
    const { radius } = solid;
    const area: number = Math.PI * radius * radius;
    return show([radius, radius, radius], [area, area, area]);
  }
  if (solid.kind === "capsule" || solid.kind === "cylinder") {
    const { radius, halfLength } = solid;
    const round: number = solid.kind === "capsule" ? radius : 0;
    const area: number = Math.PI * radius * radius;
    const side: number = 4 * radius * halfLength + Math.PI * radius * round;
    return show([radius, halfLength + round, radius], [side, area, side]);
  }
  if (solid.kind === "box") {
    const { x, y, z } = solid.halfExtents;
    return show([x, y, z], [4 * y * z, 4 * z * x, 4 * x * y]);
  }

  const { positions, indices }: ISolidFaces = faces ?? listSolidFaces(solid);
  const count: number = indices ? indices.length : positions.length / 3;
  const closed: boolean = solid.kind !== "mesh" || solid.closed;
  const low: [number, number, number] = [Infinity, Infinity, Infinity];
  const high: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  // Of a closed surface half of the faces look against the stream.
  const shown: [number, number, number] = [0, 0, 0];
  const side: number = closed ? 1 / 4 : 1 / 2;
  for (let at: number = 0; at < count; at += 3) {
    const a: number = 3 * (indices ? indices[at]! : at);
    const b: number = 3 * (indices ? indices[at + 1]! : at + 1);
    const c: number = 3 * (indices ? indices[at + 2]! : at + 2);
    for (let axis: number = 0; axis < 3; ++axis) {
      low[axis] = Math.min(low[axis]!, positions[a + axis]!, positions[b + axis]!, positions[c + axis]!);
      high[axis] = Math.max(high[axis]!, positions[a + axis]!, positions[b + axis]!, positions[c + axis]!);
    }
    const ax: number = positions[b]! - positions[a]!;
    const ay: number = positions[b + 1]! - positions[a + 1]!;
    const az: number = positions[b + 2]! - positions[a + 2]!;
    const bx: number = positions[c]! - positions[a]!;
    const by: number = positions[c + 1]! - positions[a + 1]!;
    const bz: number = positions[c + 2]! - positions[a + 2]!;
    shown[0] += side * Math.abs(ay * bz - az * by);
    shown[1] += side * Math.abs(az * bx - ax * bz);
    shown[2] += side * Math.abs(ax * by - ay * bx);
  }
  return show(
    [(high[0] - low[0]) / 2, (high[1] - low[1]) / 2, (high[2] - low[2]) / 2],
    shown,
    [(low[0] + high[0]) / 2, (low[1] + high[1]) / 2, (low[2] + high[2]) / 2],
  );
}

function toVector([x, y, z]: readonly number[]): IAutoMovieVector3 {
  return { x: x!, y: y!, z: z! };
}
