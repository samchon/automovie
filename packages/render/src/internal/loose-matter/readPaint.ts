import * as THREE from "three";

import { nearestSurfaceTriangle } from "../collision-inspection/nearestSurfaceTriangle";
import type { IDrawnParts } from "./IDrawnParts";
import type { ILooseSurface } from "./ILooseSurface";
import type { IPaint } from "./IPaint";
import type { ISheetAttribute } from "./ISheetAttribute";

/**
 * Project the channels that have no direct corner correspondence at rest.
 *
 * @param drawn Prepared rest triangles, spatial hierarchy and attribute readers of the shown
 *   meshes.
 * @param rest The places of the points without strain.
 */
export function readPaint(
  drawn: IDrawnParts,
  surface: ILooseSurface,
  rest: Float32Array,
): readonly IPaint[] {
  const count: number = rest.length / 3;
  const missing: readonly [string, number][] = [...drawn.sizes].filter(
    ([name]: [string, number]): boolean => !surface.attributes?.some((
      channel: ISheetAttribute,
    ): boolean => channel.name === name),
  );
  if (surface.coordinates || missing.length === 0 || drawn.hierarchy === null)
    return [];
  const { values, triangles }: IDrawnParts["surface"] = drawn.surface;
  const places: Float32Array = new Float32Array(3 * surface.points.length);
  surface.place(rest, places, new Float32Array(places.length));
  const paint: readonly IPaint[] = missing.map(
    ([name, size]: [string, number]): IPaint => ({
      name,
      size,
      sides: [0, 1].map((): Float32Array => new Float32Array(size * count)),
    }),
  );
  const seen: Set<number> = new Set();
  const triangle: THREE.Triangle = new THREE.Triangle();
  for (const [vertex, point] of surface.points.entries()) {
    const side: number = surface.sides[vertex]!;
    if (seen.has(2 * point + side)) continue;
    seen.add(2 * point + side);
    const at: THREE.Vector3 = new THREE.Vector3().fromArray(places, 3 * vertex);
    const { ordinal }: ReturnType<typeof nearestSurfaceTriangle> = nearestSurfaceTriangle(
      drawn.surface,
      drawn.hierarchy,
      at,
    );
    if (ordinal < 0) continue;
    const met: readonly number[] = [0, 1, 2].map(
      (corner: number): number => triangles[3 * ordinal + corner]!,
    );
    triangle.set(values[met[0]!]!, values[met[1]!]!, values[met[2]!]!);
    // A triangle without an area has no shares, and its first corner speaks for it.
    const shares: THREE.Vector3 = triangle.getBarycoord(triangle.closestPointToPoint(at, new THREE.Vector3()), new THREE.Vector3())
      ?? new THREE.Vector3(1, 0, 0);
    for (const { name, size, sides } of paint)
      for (let part: number = 0; part < size; ++part)
        sides[side]![size * point +
          part] = met.reduce((
          sum: number,
          corner: number,
          i: number,
        ): number =>
          sum + shares.getComponent(i) * drawn.readAttribute(name, corner, part), 0);
  }
  return paint;
}
