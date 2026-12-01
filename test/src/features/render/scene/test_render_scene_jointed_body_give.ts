import {
  AutoMovieEngineKinematics,
  AutoMovieEnginePhysicalGeometry,
} from "@automovie/engine";
import type { IAutoMoviePreparePhysicalGeometry } from "@automovie/interface";
import {
  AutoMovieRenderCollisionSource,
  AutoMovieRenderInspection,
} from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

/**
 * Two parts of one jointed body that pass into each other within its give rest
 * in contact; deeper, they are an error, as the motion tangle audit grades them
 * (`AutoMovieEngineKinematics.HUMANOID_SKIN_GIVE`, 10 mm).
 *
 * Each body is two parts side by side along X under one root, declared with no
 * excluded pair and the human skin's give:
 *
 * 1. Two unit boxes (exact displayed solids) overlapping 5 mm give no finding;
 *    overlapping 20 mm they give one error finding for the pair.
 * 2. The same two boxes overlapping 5 mm, not declared as a jointed body, give one
 *    finding: the give is the declaration's.
 * 3. Two closed icosahedra of radius 0.1 m (drawn surfaces, read by the witness
 *    search) overlapping 4 mm give no finding; overlapping 25 mm they give one
 *    error finding. The facets lie within 1.3 mm of the sphere at this
 *    subdivision, so the drawn depths stay on their side of 10 mm.
 */
export async function test_render_scene_jointed_body_give(): Promise<void> {
  const geometry: IAutoMoviePreparePhysicalGeometry.IQueries =
    await AutoMovieEnginePhysicalGeometry.prepare();
  const give: number = AutoMovieEngineKinematics.HUMANOID_SKIN_GIVE;

  function observe(
    make: () => THREE.BufferGeometry,
    span: number,
    overlap: number,
    declared: boolean,
  ): AutoMovieRenderInspection.IPlacedSceneCollisionResult {
    const root: THREE.Scene = new THREE.Scene();
    const body: THREE.Group = new THREE.Group();
    const parts: THREE.Mesh[] = ["left", "right"].map(
      (name: string, i: number): THREE.Mesh => {
        const mesh: THREE.Mesh = new THREE.Mesh(
          make(),
          new THREE.MeshBasicMaterial(),
        );
        mesh.name = name;
        mesh.position.x = i * (span - overlap);
        body.add(mesh);
        return mesh;
      },
    );
    if (declared)
      AutoMovieRenderCollisionSource.bindJointedBody(body, {
        parts,
        exclusions: [],
        give,
      });
    root.add(body);
    root.updateMatrixWorld(true);
    return AutoMovieRenderInspection.observePlacedSceneCollisions({
      time: { filmSeconds: 0 },
      layers: [{ id: "main", root, localSeconds: 0 }],
      geometry,
      limits: {
        comparisons: 100_000,
        posedVertices: 1_000_000,
        surfaceTriangles: 10_000_000,
        sweptCells: 1_000,
      },
    });
  }
  function errors(
    result: AutoMovieRenderInspection.IPlacedSceneCollisionResult,
  ): number {
    return result.findings.filter(
      (finding): boolean => finding.category === "error",
    ).length;
  }
  const box = (): THREE.BufferGeometry => new THREE.BoxGeometry(1, 1, 1);
  const ball = (): THREE.BufferGeometry =>
    new THREE.IcosahedronGeometry(0.1, 3);

  // 1. Exact boxes of one jointed body.
  TestValidator.equals(
    "boxes of one body overlapping 5 mm rest in contact",
    observe(box, 1, 0.005, true).findings.length,
    0,
  );
  TestValidator.equals(
    "boxes of one body overlapping 20 mm are one error",
    errors(observe(box, 1, 0.02, true)),
    1,
  );

  // 2. The same boxes, not declared.
  TestValidator.equals(
    "undeclared boxes overlapping 5 mm are one finding",
    observe(box, 1, 0.005, false).findings.length,
    1,
  );

  // 3. Drawn surfaces of one jointed body.
  TestValidator.equals(
    "icosahedra of one body overlapping 4 mm rest in contact",
    observe(ball, 0.2, 0.004, true).findings.length,
    0,
  );
  TestValidator.equals(
    "icosahedra of one body overlapping 25 mm are one error",
    errors(observe(ball, 0.2, 0.025, true)),
    1,
  );
}
