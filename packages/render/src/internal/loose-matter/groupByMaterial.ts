import * as THREE from "three";

import { nearestSurfaceTriangle } from "../collision-inspection/nearestSurfaceTriangle";
import type { IDrawnParts } from "./IDrawnParts";
import type { ILooseSurface } from "./ILooseSurface";
import type { IMaterialGrouping } from "./IMaterialGrouping";
import type { IMaterialSlot } from "./IMaterialSlot";

/**
 * Group the triangles of a loose surface by the material of the drawn part nearest to each
 * triangle's centroid at rest.
 *
 * When the shown meshes share at most one material, returns the triangles unchanged with no
 * groups.
 */
export function groupByMaterial(
  surface: ILooseSurface,
  rest: Float32Array,
  drawn: IDrawnParts,
): IMaterialGrouping {
  if (drawn.slots.length <= 1 || drawn.hierarchy === null)
    return {
      triangles: surface.triangles,
      groups: [],
      slots: drawn.slots,
    };

  const places: Float32Array = new Float32Array(3 * surface.points.length);
  surface.place(rest, places, new Float32Array(places.length));
  const buckets: number[][] = Array.from(
    { length: drawn.slots.length },
    (): number[] => [],
  );
  const centroid: THREE.Vector3 = new THREE.Vector3();
  const count: number = surface.triangles.length;
  for (let first: number = 0; first < count; first += 3) {
    const a: number = surface.triangles[first]!;
    const b: number = surface.triangles[first + 1]!;
    const c: number = surface.triangles[first + 2]!;
    centroid.set(
      (places[3 * a]! + places[3 * b]! + places[3 * c]!) / 3,
      (places[3 * a + 1]! + places[3 * b + 1]! + places[3 * c + 1]!) / 3,
      (places[3 * a + 2]! + places[3 * b + 2]! + places[3 * c + 2]!) / 3,
    );
    const { ordinal }: ReturnType<typeof nearestSurfaceTriangle> =
      nearestSurfaceTriangle(drawn.surface, drawn.hierarchy, centroid);
    const slot: number = ordinal >= 0 ? drawn.triangleSlots[ordinal]! : 0;
    const bucket: number[] = buckets[slot]!;
    bucket.push(a, b, c);
  }

  const ordered: number[] = [];
  const groups: {
    readonly start: number;
    readonly count: number;
    readonly materialIndex: number;
  }[] = [];
  const used: IMaterialSlot[] = [];
  for (const [slotIndex, bucket] of buckets.entries()) {
    if (bucket.length === 0) continue;
    const materialIndex: number = used.length;
    used.push(drawn.slots[slotIndex]!);
    groups.push({
      start: ordered.length,
      count: bucket.length,
      materialIndex,
    });
    for (const vertex of bucket) ordered.push(vertex);
  }
  if (used.length <= 1)
    return {
      triangles: ordered,
      groups: [],
      slots: used.length === 1 ? used : drawn.slots.slice(0, 1),
    };
  return {
    triangles: ordered,
    groups,
    slots: used,
  };
}
