import * as THREE from "three";

import type { ICollisionTriangleSurface } from "./ICollisionTriangleSurface";
import type { IHierarchy } from "./IHierarchy";
import type { ISurfaceCut } from "./ISurfaceCut";

/**
 * Find the line along which two surfaces cross.
 *
 * The end of each piece of the line is where an edge of one triangle passes
 * through the other. A point on a plane counts as lying before it, so an edge
 * that ends there passes on exactly one side, and the volumes that place the
 * point inside a triangle are the negatives of each other for its neighbour, so
 * no edge slips through between two triangles. Triangles in one plane only
 * touch.
 *
 * @reference C. Ericson, "Real-Time Collision Detection", 2005, section 5.3.6, a line against a triangle by scalar triple products
 *
 * @param owns Which points of the line count; all when absent.
 */
export function cutSurfaces(
  first: ICollisionTriangleSurface,
  firstTree: IHierarchy,
  second: ICollisionTriangleSurface,
  secondTree: IHierarchy,
  owns?: (point: THREE.Vector3) => boolean,
): ISurfaceCut {
  const edges: [Map<number, Set<number>>, Map<number, Set<number>>] = [
    new Map(),
    new Map(),
  ];
  let length: number = 0;
  let found: THREE.Vector3 | null = null;
  const ends: THREE.Vector3[] = [];
  const passed: [number, number, number][] = [];

  function pierce(
    side: number,
    { values, triangles }: ICollisionTriangleSurface,
    at: number,
    face: ICollisionTriangleSurface,
    faceAt: number,
  ): void {
    const a: THREE.Vector3 = face.values[face.triangles[faceAt]!]!;
    const b: THREE.Vector3 = face.values[face.triangles[faceAt + 1]!]!;
    const c: THREE.Vector3 = face.values[face.triangles[faceAt + 2]!]!;
    const normal: THREE.Vector3 = new THREE.Vector3()
      .subVectors(b, a)
      .cross(new THREE.Vector3().subVectors(c, a));
    for (let i: number = 0; i < 3; ++i) {
      const u: number = triangles[at + i]!;
      const v: number = triangles[at + ((i + 1) % 3)]!;
      // Both triangles of an edge ask about it from the same end.
      const p: THREE.Vector3 = values[Math.min(u, v)]!;
      const q: THREE.Vector3 = values[Math.max(u, v)]!;
      const before: number = normal.dot(new THREE.Vector3().subVectors(p, a));
      const behind: number = normal.dot(new THREE.Vector3().subVectors(q, a));
      if (before >= 0 === behind >= 0) continue;
      const line: THREE.Vector3 = new THREE.Vector3().subVectors(q, p);
      const [x, y, z]: THREE.Vector3[] = [a, b, c].map(
        (corner: THREE.Vector3): THREE.Vector3 =>
          new THREE.Vector3().subVectors(corner, p),
      );
      const volumes: number[] = [
        line.dot(new THREE.Vector3().crossVectors(x!, y!)),
        line.dot(new THREE.Vector3().crossVectors(y!, z!)),
        line.dot(new THREE.Vector3().crossVectors(z!, x!)),
      ];
      if (
        !volumes.every((volume: number): boolean => volume >= 0) &&
        !volumes.every((volume: number): boolean => volume <= 0)
      )
        continue;
      ends.push(
        new THREE.Vector3().lerpVectors(p, q, before / (before - behind)),
      );
      passed.push([side, Math.min(u, v), Math.max(u, v)]);
    }
  }

  function visit(a: IHierarchy, b: IHierarchy): void {
    if (!overlaps(a, b)) return;
    if (a.type === "leaf" && b.type === "leaf") {
      for (const { ordinal: i, ...low } of a.triangles)
        for (const { ordinal: j, ...high } of b.triangles) {
          if (!overlaps(low, high)) continue;
          ends.length = 0;
          passed.length = 0;
          pierce(0, first, i * 3, second, j * 3);
          pierce(1, second, j * 3, first, i * 3);
          if (ends.length === 0 || (owns !== undefined &&
            !ends.some(owns)))
            continue;
          found ??= ends[0]!;
          length +=
            Math.max(...ends.map((end: THREE.Vector3): number => end.distanceTo(ends[0]!)));
          for (const [side, u, v] of passed) {
            const held: Set<number> | undefined = edges[side]!.get(u);
            if (held === undefined) edges[side]!.set(u, new Set([v]));
            else held.add(v);
          }
        }
      return;
    }
    if (a.type === "branch" && (b.type === "leaf" || size(a) > size(b))) {
      visit(a.left, b);
      visit(a.right, b);
    } else if (b.type === "branch") {
      visit(a, b.left);
      visit(a, b.right);
    }
  }
  visit(firstTree, secondTree);
  return { length, edges, point: found };
}

function overlaps(
  a: Pick<IHierarchy, "low" | "high">,
  b: Pick<IHierarchy, "low" | "high">,
): boolean {
  return [0, 1, 2].every((axis: number): boolean =>
    a.low[axis]! <= b.high[axis]! && b.low[axis]! <= a.high[axis]!);
}

function size({ low, high }: Pick<IHierarchy, "low" | "high">): number {
  return high[0]! - low[0]! + (high[1]! - low[1]!) + (high[2]! - low[2]!);
}
