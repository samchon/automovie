import { AutoMovieEnginePhysicalGeometry } from "@automovie/engine";
import type { IAutoMoviePreparePhysicalGeometry } from "@automovie/interface";
import { AutoMovieRenderInspection } from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

import { readCollisionTopology } from "../../../../../packages/render/src/internal/collision-inspection/readCollisionTopology";

/**
 * An edge witness between closed drawn surfaces needs triangle work for both
 * crossings and winding.
 *
 * Scenarios:
 *
 * 1. Two perpendicular subdivided beams have no vertices inside each other,
 *    but the thinner beam's longitudinal edges pass inside the thicker beam.
 *    A complete search confirms their penetration.
 * 2. With zero triangle visits, the same pair defers coverage before scanning.
 * 3. With 20 visits, one crossing scan fits, leaving no visits for winding.
 * 4. Translating the same bound geometry preserves the witness at its new
 *    world position.
 * 5. A diagonal beam misses the corner of a box despite their overlapping
 *    world bounds. The complete surface query clears the candidate.
 */
export async function test_render_scene_collision_edge_budget(): Promise<void> {
  const geometry: IAutoMoviePreparePhysicalGeometry.IQueries =
    await AutoMovieEnginePhysicalGeometry.prepare();
  const root: THREE.Scene = new THREE.Scene();
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  const thin: THREE.Mesh = new THREE.Mesh(
    new THREE.BoxGeometry(4, 0.5, 0.25, 1, 2, 1),
    material,
  );
  const thick: THREE.Mesh = new THREE.Mesh(
    new THREE.BoxGeometry(4, 0.5, 0.5, 1, 2, 1),
    material,
  );
  thin.name = "thin";
  thick.name = "thick";
  thick.rotation.z = Math.PI / 2;
  readCollisionTopology.bindGeometry(thin.geometry);
  readCollisionTopology.bindGeometry(thick.geometry);
  root.add(thin, thick);
  root.updateMatrixWorld(true);

  function observe(surfaceTriangles: number): IObservation {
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
          surfaceTriangles,
          sweptCells: 1_000,
        },
        spent,
      });
    return { result, spent: spent.surfaceTriangles };
  }

  const complete: IObservation = observe(1_000_000);
  TestValidator.predicate(
    "a beam edge confirms the penetration",
    complete.result.findings.some(({ category }) => category === "error"),
  );
  for (const limit of [0, 20]) {
    const bounded: IObservation = observe(limit);
    TestValidator.predicate(
      "an unfinished edge search defers coverage",
      bounded.result.coverage.some(
        (row) =>
          !row.success &&
          row.type === "deferred" &&
          row.reason === "surface-witness-limit",
      ),
    );
    TestValidator.predicate(
      "an unfinished edge search confirms no penetration",
      !bounded.result.findings.some(({ category }) => category === "error"),
    );
    TestValidator.equals("triangle visits committed", bounded.spent, limit);
  }

  root.position.x = 64;
  root.updateMatrixWorld(true);
  TestValidator.predicate(
    "the translated beams report penetration at their new location",
    observe(1_000_000).result.findings.some(
      ({ category, witness: { point } }) =>
        category === "error" &&
        point !== undefined &&
        point.x > 62 &&
        point.x < 66,
    ),
  );

  // Every point of the diagonal beam has y - x greater than one.
  // The box occupies x and y in [-0.5, 0.5].
  root.position.x = 0;
  thin.rotation.z = Math.PI / 4;
  thin.position.y = 1.5;
  thick.rotation.z = 0;
  thick.scale.set(0.25, 2, 1);
  root.updateMatrixWorld(true);
  const clear: IObservation = observe(1_000_000);
  TestValidator.predicate(
    "the corner miss reaches the surface query",
    clear.spent > 0,
  );
  TestValidator.equals(
    "the complete surface query clears the corner miss",
    clear.result.findings.length,
    0,
  );
}

interface IObservation {
  readonly result: AutoMovieRenderInspection.IPlacedSceneCollisionResult;
  readonly spent: number;
}
