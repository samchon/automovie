import { AutoMovieEnginePhysicalGeometry } from "@automovie/engine";
import type { IAutoMoviePreparePhysicalGeometry } from "@automovie/interface";
import { AutoMovieRenderInspection } from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

import { createCollisionShellGeometry } from "../../../../tooling/test-runner/src/support/render/createCollisionShellGeometry";

/**
 * Inspect a witness inside nested directed shells.
 *
 * Scenarios:
 *
 * 1. Nested shells wound in the same direction have degree two. The scene
 *    confirms penetration even though an even-odd ray would clear it.
 * 2. Reversing the inner shell cancels the winding in the cavity. The same
 *    scene candidate clears after triangle work.
 */
export async function test_render_scene_collision_signed_winding(): Promise<void> {
  const geometry: IAutoMoviePreparePhysicalGeometry.IQueries =
    await AutoMovieEnginePhysicalGeometry.prepare();
  const nested: THREE.BufferGeometry = createCollisionShellGeometry(false);
  const cavity: THREE.BufferGeometry = createCollisionShellGeometry(true);
  const inside: THREE.Vector3 = new THREE.Vector3(0.125, 0.25, 0.375);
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
