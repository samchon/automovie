import { AutoMovieRenderInspectionGeometry } from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

/**
 * The collision collector reads a mesh's triangles and closure once per
 * geometry and reads them again whenever the drawn buffers or range change, so
 * a reused reading is never stale.
 *
 * One closed icosahedron of radius 0.1 m is collected repeatedly:
 *
 * 1. Collected twice unchanged, it is the same closed envelope part both times.
 * 2. With its draw range cut to its first half of triangles, it reads as an open
 *    surface: the range change is read.
 * 3. With its range restored and every vertex moved 0.4 m along +X and the buffer
 *    marked updated, its envelope reaches x = 0.5 m: the buffer edit is read.
 */
export function test_render_scene_collision_topology_memo(): void {
  const geometry: THREE.BufferGeometry = new THREE.IcosahedronGeometry(0.1, 1);
  const mesh: THREE.Mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial(),
  );
  mesh.name = "ball";
  const root: THREE.Scene = new THREE.Scene();
  root.add(mesh);
  root.updateMatrixWorld(true);
  function collect(): AutoMovieRenderInspectionGeometry.IResult {
    return AutoMovieRenderInspectionGeometry.collectCollisionParts(
      { root },
      { posedVertices: 1_000_000 },
    );
  }

  // 1.
  const first = collect();
  const second = collect();
  TestValidator.predicate(
    "unchanged, it is the same closed envelope part",
    first.parts.length === 1 &&
      first.parts[0]!.geometry?.kind === "envelope" &&
      JSON.stringify(first.parts) === JSON.stringify(second.parts) &&
      second.reasons.size === 0,
  );

  // 2.
  const triangles: number = geometry.getAttribute("position").count / 3;
  geometry.setDrawRange(0, 3 * Math.floor(triangles / 2));
  TestValidator.equals(
    "half drawn, it is an open surface",
    collect().reasons.get(first.parts[0]!.id),
    "open-surface",
  );

  // 3.
  geometry.setDrawRange(0, Infinity);
  const positions: THREE.BufferAttribute = geometry.getAttribute(
    "position",
  ) as THREE.BufferAttribute;
  for (let i: number = 0; i < positions.count; ++i)
    positions.setX(i, positions.getX(i) + 0.4);
  positions.needsUpdate = true;
  const moved = collect().parts[0]!.geometry;
  TestValidator.predicate(
    "an edited buffer is read again",
    moved?.kind === "envelope" && moved.bounds.max.x >= 0.5 - 1e-9,
  );
}
