import type {
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";

import { FRAME } from "./FRAME";
import type { IFlowSolid } from "./IFlowSolid";
import { measureSolid } from "./measureSolid";
import { readPoint } from "./readPoint";
import { turnVector } from "./turnVector";
import { writeStillFrame } from "./writeStillFrame";

/**
 * Prepare one solid for a fluid: its volume, its extents and the area that it shows.
 *
 * A ground never moves and nothing streams around it, so it gives `null`.
 *
 * @param link Number of its link.
 */
export function prepareFlowSolid(
  solid: IAutoMovieRigSolid,
  link: number,
  measured: ReturnType<typeof measureSolid> = measureSolid(solid, true),
): IFlowSolid | null {
  if (solid.kind === "terrain") return null;
  const frame: Float64Array = new Float64Array(FRAME);
  writeStillFrame(solid.transform, frame, 0);
  const place = (
    half: readonly [number, number, number],
    shown: readonly [number, number, number],
    volume: number,
    [x, y, z]: readonly number[] = [0, 0, 0],
  ): IFlowSolid => ({
    link,
    centre: toVector(readPoint(frame, 0, { x, y, z })),
    axes: [
      toVector(turnVector(frame, { x: 1, y: 0, z: 0 }, 1)),
      toVector(turnVector(frame, { x: 0, y: 1, z: 0 }, 1)),
      toVector(turnVector(frame, { x: 0, y: 0, z: 1 }, 1)),
    ],
    half,
    shown,
    volume,
  });

  if (solid.kind === "sphere") {
    const { radius } = solid;
    const area: number = Math.PI * radius * radius;
    return place(
      [radius, radius, radius],
      [area, area, area],
      measured.volume,
    );
  }
  if (solid.kind === "capsule" || solid.kind === "cylinder") {
    const { radius, halfLength } = solid;
    const round: number = solid.kind === "capsule" ? radius : 0;
    const area: number = Math.PI * radius * radius;
    const side: number = 4 * radius * halfLength + Math.PI * radius * round;
    return place(
      [radius, halfLength + round, radius],
      [side, area, side],
      measured.volume,
    );
  }
  if (solid.kind === "box") {
    const { x, y, z } = solid.halfExtents;
    return place([x, y, z], [4 * y * z, 4 * z * x, 4 * x * y], measured.volume);
  }

  const positions = measured.positions ?? (solid.kind === "mesh" ? solid.positions : []);
  const indices = measured.indices ?? (solid.kind === "mesh" ? solid.indices : undefined);
  const count = indices ? indices.length : positions.length / 3;
  const closed: boolean = solid.kind !== "mesh" || solid.closed;
  const low: [number, number, number] = [Infinity, Infinity, Infinity];
  const high: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  // Of a closed surface half of the faces look against the stream.
  const shown: [number, number, number] = [0, 0, 0];
  const side: number = closed ? 1 / 4 : 1 / 2;
  for (let at = 0; at < count; at += 3) {
    const a = 3 * (indices ? indices[at]! : at);
    const b = 3 * (indices ? indices[at + 1]! : at + 1);
    const c = 3 * (indices ? indices[at + 2]! : at + 2);
    for (let axis = 0; axis < 3; ++axis) {
      low[axis] = Math.min(low[axis]!, positions[a + axis]!, positions[b + axis]!, positions[c + axis]!);
      high[axis] = Math.max(high[axis]!, positions[a + axis]!, positions[b + axis]!, positions[c + axis]!);
    }
    const ax = positions[b]! - positions[a]!;
    const ay = positions[b + 1]! - positions[a + 1]!;
    const az = positions[b + 2]! - positions[a + 2]!;
    const bx = positions[c]! - positions[a]!;
    const by = positions[c + 1]! - positions[a + 1]!;
    const bz = positions[c + 2]! - positions[a + 2]!;
    shown[0] += side * Math.abs(ay * bz - az * by);
    shown[1] += side * Math.abs(az * bx - ax * bz);
    shown[2] += side * Math.abs(ax * by - ay * bx);
  }
  const centre = measured.middle ?? low.map((value, axis) => (value + high[axis]!) / 2);
  return place(
    [(high[0] - low[0]) / 2, (high[1] - low[1]) / 2, (high[2] - low[2]) / 2],
    shown,
    measured.volume,
    centre,
  );
}

function toVector([x, y, z]: readonly number[]): IAutoMovieVector3 {
  return { x, y, z };
}
