import * as THREE from "three";

import type { ICollisionTriangleSurface } from "../collision-inspection/ICollisionTriangleSurface";
import { buildTriangleHierarchy } from "../collision-inspection/buildTriangleHierarchy";
import { nearestSurfaceTriangle } from "../collision-inspection/nearestSurfaceTriangle";
import type { ILooseSurface } from "./ILooseSurface";
import type { IPaint } from "./IPaint";

/**
 * Read the texture coordinates and colours of drawn parts at rest where the matter that
 * they show lies, at the nearest place of the drawn surfaces.
 *
 * @param meshes The drawn meshes. `toBody` turns the axes of one into those in which `rest`
 *   stands.
 * @param rest The places of the points without strain.
 */
export function readPaint(
  meshes: readonly { readonly mesh: THREE.Mesh; readonly toBody: THREE.Matrix4 }[],
  surface: ILooseSurface,
  rest: Float32Array,
): readonly IPaint[] {
  /** The painted attributes, and what each mesh holds of them from its first vertex on. */
  const sizes: Map<string, number> = new Map();
  const spans: { readonly first: number; readonly attributes: THREE.BufferGeometry["attributes"] }[] = [];
  /** Number of the mesh of each vertex. */
  const owners: number[] = [];
  const values: THREE.Vector3[] = [];
  const corners: number[] = [];
  const count: number = rest.length / 3;
  if (surface.coordinates) return [];
  for (const { mesh, toBody } of meshes) {
    const { attributes, index }: THREE.BufferGeometry = mesh.geometry;
    const first: number = values.length;
    const vertices: number = attributes.position?.count ?? 0;
    for (let vertex: number = 0; vertex < vertices; ++vertex) {
      owners.push(spans.length);
      values.push(mesh.getVertexPosition(vertex, new THREE.Vector3()).applyMatrix4(toBody));
    }
    for (let at: number = 0; at < (index?.count ?? vertices); ++at)
      corners.push(first + (index?.getX(at) ?? at));
    for (const [name, { itemSize }] of Object.entries(attributes))
      if (PAINTED.test(name) && !sizes.has(name)) sizes.set(name, itemSize);
    spans.push({ first, attributes });
  }
  if (sizes.size === 0 || corners.length < 3) return [];
  const triangles: Uint32Array = Uint32Array.from(corners);
  const drawn: ICollisionTriangleSurface = { values, triangles };

  /** A number of a painted attribute at a vertex. A mesh without it is white, and at the origin of its texture. */
  function read(name: string, vertex: number, part: number): number {
    const { first, attributes } = spans[owners[vertex]!]!;
    return attributes[name]?.getComponent(vertex - first, part) ?? (name === "color" ? 1 : 0);
  }
  const hierarchy: ReturnType<typeof buildTriangleHierarchy> = buildTriangleHierarchy(
    drawn,
  );

  const places: Float32Array = new Float32Array(3 * surface.points.length);
  surface.place(rest, places, new Float32Array(places.length));
  const paint: readonly IPaint[] = Array.from(sizes, ([name, size]): IPaint => ({
    name,
    size,
    sides: [0, 1].map((): Float32Array => new Float32Array(size * count)),
  }));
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
    const met: readonly number[] = [0, 1, 2].map(
      (corner): number => triangles[3 * ordinal + corner]!,
    );
    triangle.set(
      values[met[0]!]!,
      values[met[1]!]!,
      values[met[2]!]!,
    );
    // A triangle without an area has no shares, and its first corner speaks for it.
    const shares: THREE.Vector3 = triangle.getBarycoord(triangle.closestPointToPoint(at, new THREE.Vector3()), new THREE.Vector3())
      ?? new THREE.Vector3(1, 0, 0);
    for (const { name, size, sides } of paint)
      for (let part: number = 0; part < size; ++part)
        sides[side]![size * point +
          part] = met.reduce((
          sum,
          corner,
          i,
        ): number =>
          sum + shares.getComponent(i) * read(name, corner, part), 0);
  }
  return paint;
}

/** Texture coordinates and colours, which belong to the matter and move with it. */
const PAINTED: RegExp = /^(uv\d*|color)$/;
