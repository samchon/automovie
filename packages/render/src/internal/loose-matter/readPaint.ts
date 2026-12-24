import * as THREE from "three";

import type { ICollisionTriangleSurface } from "../collision-inspection/ICollisionTriangleSurface";
import { buildTriangleHierarchy } from "../collision-inspection/buildTriangleHierarchy";
import { nearestSurfaceTriangle } from "../collision-inspection/nearestSurfaceTriangle";
import type { ILooseSurface } from "./ILooseSurface";
import type { IPaint } from "./IPaint";

/**
 * Read the texture coordinates and colours of a drawn part at rest where the matter of
 * its loose part lies, at the nearest place of the drawn surface.
 *
 * @param toBody Turns the axes of the mesh into those in which `rest` stands.
 * @param rest The places of the points without strain.
 */
export function readPaint(
  mesh: THREE.Mesh,
  toBody: THREE.Matrix4,
  surface: ILooseSurface,
  rest: Float32Array,
): readonly IPaint[] {
  const { attributes, index }: THREE.BufferGeometry = mesh.geometry;
  const names: readonly string[] = Object.keys(attributes).filter(
    (name): boolean => PAINTED.test(name),
  );
  const count: number = rest.length / 3;
  if (names.length === 0 || !attributes.position) return [];
  if (surface.coordinates) return [];
  const values: THREE.Vector3[] = Array.from(
    { length: attributes.position.count },
    (_, vertex): THREE.Vector3 =>
      mesh.getVertexPosition(vertex, new THREE.Vector3()).applyMatrix4(toBody),
  );
  const triangles: Uint32Array = Uint32Array.from(
    { length: index?.count ?? values.length },
    (_, at): number => index?.getX(at) ?? at,
  );
  if (triangles.length < 3) return [];
  const drawn: ICollisionTriangleSurface = { values, triangles };
  const hierarchy: ReturnType<typeof buildTriangleHierarchy> = buildTriangleHierarchy(
    drawn,
  );

  const places: Float32Array = new Float32Array(3 * surface.points.length);
  surface.place(rest, places, new Float32Array(places.length));
  const paint: readonly IPaint[] = names.map((name): IPaint => {
    const size: number = attributes[name]!.itemSize;
    return {
      name,
      size,
      sides: [0, 1].map((): Float32Array => new Float32Array(size * count)),
    };
  });
  const seen: Set<number> = new Set();
  const triangle: THREE.Triangle = new THREE.Triangle();
  for (const [vertex, point] of surface.points.entries()) {
    const side: number = surface.sides[vertex]!;
    if (seen.has(2 * point + side)) continue;
    seen.add(2 * point + side);
    const at: THREE.Vector3 = new THREE.Vector3().fromArray(places, 3 * vertex);
    const { ordinal }: ReturnType<typeof nearestSurfaceTriangle> = nearestSurfaceTriangle(
      drawn,
      hierarchy,
      at,
    );
    if (ordinal < 0) continue;
    const corners: readonly number[] = [0, 1, 2].map(
      (corner): number => triangles[3 * ordinal + corner]!,
    );
    triangle.set(
      values[corners[0]!]!,
      values[corners[1]!]!,
      values[corners[2]!]!,
    );
    // A triangle without an area has no shares, and its first corner speaks for it.
    const shares: THREE.Vector3 = triangle.getBarycoord(triangle.closestPointToPoint(at, new THREE.Vector3()), new THREE.Vector3())
      ?? new THREE.Vector3(1, 0, 0);
    for (const { name, size, sides } of paint)
      for (let part: number = 0; part < size; ++part)
        sides[side]![size * point +
          part] = corners.reduce((
          sum,
          corner,
          i,
        ): number =>
          sum + shares.getComponent(i) * attributes[name]!.getComponent(corner, part), 0);
  }
  return paint;
}

/** Texture coordinates and colours, which belong to the matter and move with it. */
const PAINTED: RegExp = /^(uv\d*|color)$/;
