import { AutoMovieEnginePhysicalGeometry } from "@automovie/engine";
import type { IAutoMoviePreparePhysicalGeometry } from "@automovie/interface";
import { AutoMovieRenderInspection } from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

import { readCollisionTopology } from "../../../../../packages/render/src/internal/collision-inspection/readCollisionTopology";
import { prepareLazyCollisionSurface } from "../../../../../packages/render/src/internal/collision-inspection/prepareLazyCollisionSurface";
import { readCollisionRayWinding } from "../../../../../packages/render/src/internal/collision-inspection/readCollisionRayWinding";
import { readCrossingCollisionTriangles } from "../../../../../packages/render/src/internal/collision-inspection/readCrossingCollisionTriangles";

/**
 * Inspect a witness inside nested directed shells.
 *
 * Scenarios:
 *
 * 1. Nested shells wound in the same direction have degree two. The scene
 *    confirms penetration even though an even-odd ray would clear it.
 * 2. Reversing the inner shell cancels the winding in the cavity. The same
 *    scene candidate clears after triangle work.
 * 3. A ray on a face diagonal or beginning on a face defers to the legacy
 *    winding. Rest-space closure across a slightly separated seam also
 *    leaves the integer ray unavailable. A cold vertex never builds the index.
 */
export async function test_render_scene_collision_signed_winding(): Promise<void> {
  const geometry: IAutoMoviePreparePhysicalGeometry.IQueries =
    await AutoMovieEnginePhysicalGeometry.prepare();
  const nested: THREE.BufferGeometry = shellGeometry(false);
  const cavity: THREE.BufferGeometry = shellGeometry(true);
  const inside: THREE.Vector3 = new THREE.Vector3(0.125, 0.25, 0.375);
  TestValidator.equals("same directed shells", winding(nested, inside), 2);
  TestValidator.equals("opposite directed shells", winding(cavity, inside), 0);
  TestValidator.equals(
    "ray on the internal face diagonal is ambiguous",
    winding(nested, new THREE.Vector3(0.125, 0.25, -0.25)),
    undefined,
  );
  TestValidator.equals(
    "ray starting on a face is ambiguous",
    winding(nested, new THREE.Vector3(1, 0.25, 0.375)),
    undefined,
  );
  TestValidator.equals(
    "rounded rest seam is insufficient for exact ray winding",
    winding(shellGeometry(false, true), inside),
    undefined,
  );

  const root: THREE.Scene = new THREE.Scene();
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  const host: THREE.Mesh = new THREE.Mesh(nested, material);
  const probe: THREE.Mesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.125, 0.125, 0.125),
    material,
  );
  host.name = "host";
  probe.name = "probe";
  probe.position.copy(inside);
  root.add(probe, host);
  root.updateMatrixWorld(true);
  function observe(): AutoMovieRenderInspection.IPlacedSceneCollisionResult {
    const spent: AutoMovieRenderInspection.IPlacedSceneCollisionLimits = {
      comparisons: 0,
      posedVertices: 0,
      surfaceTriangles: 0,
      sweptCells: 0,
    };
    const result: AutoMovieRenderInspection.IPlacedSceneCollisionResult =
      AutoMovieRenderInspection.observePlacedSceneCollisions({
        time: { filmTime: 0 },
        layers: [{ id: "main", root, localSeconds: 0 }],
        geometry,
        limits: {
          comparisons: 12_000,
          posedVertices: 100_000,
          surfaceTriangles: 1_000_000,
          sweptCells: 1_000,
        },
        spent,
      });
    TestValidator.predicate(
      "query reserves triangle visits",
      spent.surfaceTriangles > 0,
    );
    return result;
  }
  TestValidator.predicate(
    "same direction shells confirm penetration",
    observe().findings.some(({ category }) => category === "error"),
  );
  host.geometry = cavity;
  TestValidator.equals(
    "opposite shell clears the cavity",
    observe().findings.length,
    0,
  );
}

function winding(
  geometry: THREE.BufferGeometry,
  point: THREE.Vector3,
): number | undefined {
  const topology = readCollisionTopology(geometry);
  if (topology === null || !topology.closed)
    throw new Error("Fixture needs an admitted drawn solid.");
  const posed = prepareLazyCollisionSurface(
    { posedVertices: topology.positions.count },
    topology,
    (vertex: number, target: THREE.Vector3): THREE.Vector3 =>
      target.fromBufferAttribute(topology.positions, vertex),
  )();
  if (!posed.success)
    throw new Error("Fixture pose exceeded its vertex allowance.");
  TestValidator.equals(
    "a first vertex does not prepare a segment hierarchy",
    readCollisionRayWinding(posed.surface, point),
    undefined,
  );
  readCrossingCollisionTriangles(
    posed.surface,
    new THREE.Vector3(-4, 0.25, 0.375),
    new THREE.Vector3(4, 0.25, 0.375),
    0,
  );
  return readCollisionRayWinding(posed.surface, point);
}

function shellGeometry(
  reverseInner: boolean,
  separateSeam: boolean = false,
): THREE.BufferGeometry {
  const positions: number[] = [];
  for (const [size, reverse] of [
    [4, false],
    [2, reverseInner],
  ] as const) {
    const box: THREE.BoxGeometry = new THREE.BoxGeometry(size, size, size);
    const vertices = box.getAttribute("position");
    const index = box.getIndex()!;
    const order: readonly number[] = reverse ? [0, 2, 1] : [0, 1, 2];
    for (let i: number = 0; i < index.count; i += 3)
      for (const corner of order) {
        const v: number = index.getX(i + corner);
        positions.push(vertices.getX(v), vertices.getY(v), vertices.getZ(v));
      }
  }
  if (separateSeam) positions[0] = positions[0]! + 2 ** -22;
  return new THREE.BufferGeometry().setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
}
