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
 * 4. Two placements of a stock instance share its local box proof. Translating
 *    the raw position attribute without marking it updated moves both colliders.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Explains how changing the draw range, a versioned position buffer or raw stock box coordinates affects repeat reads.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the part geometry from the public collector before and after each buffer or range edit.
 * @evidence contracts/development/testing.md#independent-expectations A 0.1 m radius plus a 0.4 m translation reaches 0.5 m. Translating shared local box coordinates by 1 m moves both instance centres by 1 m from their original positions.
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

  // 4.
  const box: THREE.BoxGeometry = new THREE.BoxGeometry();
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  const batch: THREE.InstancedMesh = new THREE.InstancedMesh(box, material, 2);
  batch.name = "batch";
  batch.setMatrixAt(0, new THREE.Matrix4());
  batch.setMatrixAt(1, new THREE.Matrix4().makeTranslation(3, 0, 0));
  root.clear();
  root.add(batch);
  root.updateMatrixWorld(true);
  function centres(): (number | undefined)[] {
    return collect().parts.map(({ geometry: part }) =>
      part?.kind === "shape" ? part.collider.pose.position.x : undefined,
    );
  }
  TestValidator.equals("instance centres before an edit", centres(), [0, 3]);
  const boxPositions: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    box.getAttribute("position");
  for (let i: number = 0; i < boxPositions.count; ++i)
    boxPositions.setX(i, boxPositions.getX(i) + 1);
  TestValidator.equals("instance centres after a raw edit", centres(), [1, 4]);
  batch.dispose();
  material.dispose();
  box.dispose();
}
