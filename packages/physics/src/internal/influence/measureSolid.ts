import { AutoMovieGeometryConvexHullOperations as Hull } from "@automovie/geometry";
import type { IAutoMovieRigSolid } from "@automovie/interface";

import { measureVolume } from "./measureVolume";

/** Measure displacement without placing the solid or computing its projected area. */
export function measureSolid(
  solid: IAutoMovieRigSolid,
  centre: boolean,
): {
  readonly volume: number;
  readonly positions?: ArrayLike<number>;
  readonly indices?: ArrayLike<number>;
  readonly middle?: readonly [number, number, number];
} {
  if (solid.kind === "terrain" || (solid.kind === "mesh" && !solid.closed))
    return { volume: 0 };
  if (solid.kind === "box") {
    const { x, y, z } = solid.halfExtents;
    return { volume: 8 * x * y * z };
  }
  if (solid.kind === "sphere" || solid.kind === "capsule" || solid.kind === "cylinder") {
    const { radius } = solid;
    const area = Math.PI * radius * radius;
    if (solid.kind === "sphere") return { volume: (4 / 3) * area * radius };
    const round = solid.kind === "capsule" ? radius : 0;
    return { volume: area * (2 * solid.halfLength + (4 / 3) * round) };
  }
  if (solid.kind !== "mesh" && !centre) {
    const { faces } = Hull.readPhysicalShapeHull(solid);
    if (faces.length === 0) return { volume: 0 };
    const first = faces[0]!.loop[0];
    if (first === undefined) return { volume: 0 };
    const ox: number = first.x;
    const oy: number = first.y;
    const oz: number = first.z;
    let volume: number = 0;
    for (const { loop } of faces) {
      const p0 = loop[0];
      if (p0 === undefined) continue;
      const ax: number = p0.x - ox;
      const ay: number = p0.y - oy;
      const az: number = p0.z - oz;
      for (let i: number = 2; i < loop.length; ++i) {
        const p1 = loop[i - 1]!;
        const p2 = loop[i]!;
        const bx: number = p1.x - ox;
        const by: number = p1.y - oy;
        const bz: number = p1.z - oz;
        const cx: number = p2.x - ox;
        const cy: number = p2.y - oy;
        const cz: number = p2.z - oz;
        volume += (ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx)) / 6;
      }
    }
    return { volume };
  }
  const positions = solid.kind === "mesh"
    ? solid.positions
    : Hull.readPhysicalShapeHull(solid).faces.flatMap(({ loop }) =>
        loop.slice(2).flatMap((corner, index) =>
          [loop[0], loop[index + 1], corner].flatMap(({ x, y, z }) => [x, y, z]),
        ),
      );
  const indices = solid.kind === "mesh" ? solid.indices : undefined;
  const [volume, x, y, z] = measureVolume(positions, indices, centre);
  return centre
    ? { volume, positions, ...(indices && { indices }), middle: [x, y, z] }
    : { volume };
}
