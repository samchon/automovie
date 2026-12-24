import { AutoMovieGeometryConvexHullOperations as Hull } from "@automovie/geometry";
import type {
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";

import { FRAME } from "./FRAME";
import type { IFlowSolid } from "./IFlowSolid";
import { measureVolume } from "./measureVolume";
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
      (4 / 3) * area * radius,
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
      area * (2 * halfLength + (4 / 3) * round),
    );
  }
  if (solid.kind === "box") {
    const { x, y, z } = solid.halfExtents;
    return place([x, y, z], [4 * y * z, 4 * z * x, 4 * x * y], 8 * x * y * z);
  }

  const points: Float64Array = solid.kind === "mesh"
    ? Float64Array.from(
        [...solid.indices].flatMap((point) => [
          ...solid.positions.subarray(3 * point, 3 * point + 3),
        ]),
      )
    : Float64Array.from(
        Hull.readPhysicalShapeHull(solid).faces.flatMap(({ loop }) =>
          loop
            .slice(2)
            .flatMap((corner, index) =>
              [loop[0], loop[index + 1], corner].flatMap(({ x, y, z }) => [
                x,
                y,
                z,
              ]),
            ),
        ),
      );
  const closed: boolean = solid.kind !== "mesh" || solid.closed;
  const low: [number, number, number] = [Infinity, Infinity, Infinity];
  const high: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (const [at, value] of points.entries()) {
    low[at % 3] = Math.min(low[at % 3], value);
    high[at % 3] = Math.max(high[at % 3], value);
  }
  // Of a closed surface half of the faces look against the stream.
  const shown: [number, number, number] = [0, 0, 0];
  const side: number = closed ? 1 / 4 : 1 / 2;
  for (let at: number = 0; at < points.length; at += 9) {
    const [ax, ay, az, bx, by, bz]: readonly number[] = [
      points[at + 3] - points[at],
      points[at + 4] - points[at + 1],
      points[at + 5] - points[at + 2],
      points[at + 6] - points[at],
      points[at + 7] - points[at + 1],
      points[at + 8] - points[at + 2],
    ];
    shown[0] += side * Math.abs(ay * bz - az * by);
    shown[1] += side * Math.abs(az * bx - ax * bz);
    shown[2] += side * Math.abs(ax * by - ay * bx);
  }
  const middle: readonly number[] = low.map(
    (value, axis) => (value + high[axis]) / 2,
  );
  const [volume, ...centre]: readonly number[] = closed
    ? measureVolume(points)
    : [0, ...middle];
  return place(
    [
      (high[0] - low[0]) / 2,
      (high[1] - low[1]) / 2,
      (high[2] - low[2]) / 2,
    ],
    shown,
    volume,
    centre,
  );
}

function toVector([x, y, z]: readonly number[]): IAutoMovieVector3 {
  return { x, y, z };
}
