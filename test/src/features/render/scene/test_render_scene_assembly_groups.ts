import { AutoMovieEnginePhysicalGeometry } from "@automovie/engine";
import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMoviePreparePhysicalGeometry,
} from "@automovie/interface";
import {
  AutoMovieRenderCollisionSource,
  AutoMovieRenderInspection,
} from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

/**
 * An articulated rigid model keeps the exemption between its parts that moved
 * together since it was built, and its moved parts are checked against the
 * rest.
 *
 * A model of three unit boxes built as one rigid assembly, each overlapping the
 * next as built: the shell at the origin, the cockpit 0.5 m along +X and the
 * boom 0.5 m above the shell.
 *
 * 1. As built, no pair is a finding.
 * 2. With the boom turned 0.3 rad about Z, the shell and the cockpit, which kept
 *    their relation, are still no finding, and the boom and the shell are one.
 * 3. With the whole model moved 2 m along +X and turned 0.5 rad about Y, all three
 *    moved together and no pair is a finding.
 */
export async function test_render_scene_assembly_groups(): Promise<void> {
  const geometry: IAutoMoviePreparePhysicalGeometry.IQueries =
    await AutoMovieEnginePhysicalGeometry.prepare();
  const model: THREE.Group = new THREE.Group();
  model.name = "boat";
  function box(name: string, x: number, y: number): THREE.Mesh {
    const mesh: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial(),
    );
    mesh.name = name;
    mesh.position.set(x, y, 0);
    model.add(mesh);
    return mesh;
  }
  box("shell", 0, 0);
  box("cockpit", 0.5, 0);
  const boom: THREE.Mesh = box("boom", 0, 0.5);
  const root: THREE.Scene = new THREE.Scene();
  root.add(model);
  root.updateMatrixWorld(true);
  AutoMovieRenderCollisionSource.bindAssembly(model, model.children);

  function pairs(): string[] {
    root.updateMatrixWorld(true);
    return AutoMovieRenderInspection.observePlacedSceneCollisions({
      time: { filmSeconds: 0 },
      layers: [{ id: "main", root, localSeconds: 0 }],
      geometry,
      limits: {
        comparisons: 100_000,
        posedVertices: 100_000,
        surfaceTriangles: 1_000_000,
        sweptCells: 1_000,
      },
    }).findings.map(
      (finding: IAutoMovieInspectionDiagnostics.IFinding): string =>
        (finding.paths ?? [])
          .map((path: string): string => path.split("/").pop()!)
          .sort((a: string, b: string): number => a.localeCompare(b))
          .join(" | "),
    );
  }

  // 1.
  TestValidator.equals("as built, no finding", pairs(), []);

  // 2.
  boom.rotation.z = 0.3;
  const turned: string[] = pairs();
  TestValidator.predicate(
    `with the boom turned, the shell and the cockpit are no finding (${turned.join(", ")})`,
    !turned.includes("cockpit | shell"),
  );
  TestValidator.predicate(
    "with the boom turned, the boom and the shell are a finding",
    turned.includes("boom | shell"),
  );

  // 3.
  boom.rotation.z = 0;
  model.position.x = 2;
  model.rotation.y = 0.5;
  TestValidator.equals("moved together, no finding", pairs(), []);
}
