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
 * together since it was built, and between parts that touched as built
 * (MoveIt's default-pose rule); its moved parts are checked against every
 * other part they were apart from as built.
 *
 * A model of four unit boxes built as one rigid assembly: the shell at the
 * origin, the cockpit 0.5 m along +X and the boom 0.5 m above the shell, both
 * overlapping the shell as built, and the sheet at (-1.1, 1.2), 0.1 m from
 * the boom and apart from every part.
 *
 * Scenarios:
 *
 * 1. As built, no pair is a finding.
 * 2. With the boom turned 0.3 rad about Z, the shell and the cockpit, which kept
 *    their relation, are still no finding; the boom and the shell, which
 *    overlapped as built, are no finding; the boom and the sheet, apart as
 *    built, are one: the boom's corner enters the sheet by 25 mm.
 * 3. With the whole model moved 2 m along +X and turned 0.5 rad about Y, all four
 *    moved together and no pair is a finding.
 * 4. A nested clone retains the JSON binding but has new member UUIDs. Restoring
 *    the UUIDs lets the cloned hierarchy resolve its own members in build order.
 * 5. Moving the boom's parent outside the assembly invalidates its membership.
 *    A replacement with the recorded UUID is found under the root. A member
 *    whose UUID changes is missing even while it stays under the root.
 * 6. A 2.2 m translation moves the boom through the sheet at the span midpoint.
 *    The sweep restores the clear, articulated endpoint after reading the span.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the boat dimensions, angle, root placement, membership changes and swept span.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public assembly and inspection operations on a nested boat hierarchy, its clone, and a replacement part.
 * @evidence contracts/development/testing.md#independent-expectations The listed unit boxes establish built contacts and a disjoint boom and sheet. Moving the boom 1.1 m left puts it at the sheet's X centre, halfway between two poses clear of the sheet.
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
  const shell: THREE.Mesh = box("shell", 0, 0);
  const cockpit: THREE.Mesh = box("cockpit", 0.5, 0);
  const boom: THREE.Mesh = box("boom", 0, 0.5);
  const sheet: THREE.Mesh = box("sheet", -1.1, 1.2);
  const rig: THREE.Group = new THREE.Group();
  rig.name = "rig";
  rig.position.x = 0.25;
  boom.position.x = -0.25;
  model.add(rig);
  rig.add(boom);
  const root: THREE.Scene = new THREE.Scene();
  root.add(model);
  root.updateMatrixWorld(true);
  const parts: readonly THREE.Mesh[] = [shell, cockpit, boom, sheet];
  AutoMovieRenderCollisionSource.bindAssembly(model, parts);

  function groups(object: THREE.Object3D): string[][] | undefined {
    object.updateWorldMatrix(true, true);
    return AutoMovieRenderCollisionSource.assemblyGroups(object)?.map(
      (members: ReadonlySet<THREE.Object3D>): string[] =>
        Array.from(members, (member: THREE.Object3D): string => member.name),
    );
  }

  function pair(finding: IAutoMovieInspectionDiagnostics.IFinding): string {
    return (finding.paths ?? [])
      .map((path: string): string => path.split("/").pop()!)
      .sort((a: string, b: string): number => a.localeCompare(b))
      .join(" | ");
  }

  function pairs(): string[] {
    root.updateMatrixWorld(true);
    return AutoMovieRenderInspection.observePlacedSceneCollisions({
      time: { filmTime: 0 },
      layers: [{ id: "main", root, localSeconds: 0 }],
      geometry,
      limits: {
        comparisons: 100_000,
        posedVertices: 100_000,
        surfaceTriangles: 1_000_000,
        sweptCells: 1_000,
      },
    }).findings.map(pair);
  }

  // 1.
  TestValidator.equals("as built, no finding", pairs(), []);

  // 2.
  boom.rotation.z = 0.3;
  const articulated: string[][] = [
    ["shell", "cockpit", "sheet"],
    ["boom"],
  ];
  TestValidator.equals("articulated group order", groups(model), articulated);
  const turned: string[] = pairs();
  TestValidator.predicate(
    `with the boom turned, the shell and the cockpit are no finding (${turned.join(", ")})`,
    !turned.includes("cockpit | shell"),
  );
  TestValidator.predicate(
    "with the boom turned, the boom and the shell, touching as built, are no finding",
    !turned.includes("boom | shell"),
  );
  TestValidator.predicate(
    "with the boom turned, the boom and the sheet, apart as built, are a finding",
    turned.includes("boom | sheet"),
  );

  // 3.
  boom.rotation.z = 0;
  model.position.x = 2;
  model.rotation.y = 0.5;
  TestValidator.equals("moved together, no finding", pairs(), []);

  // 4.
  const clone: THREE.Group = model.clone();
  TestValidator.equals(
    "clone retains the JSON binding",
    JSON.stringify(clone.userData),
    JSON.stringify(model.userData),
  );
  TestValidator.equals("clone has new member UUIDs", groups(clone), undefined);
  for (const part of parts) clone.getObjectByName(part.name)!.uuid = part.uuid;
  TestValidator.equals("restored UUIDs resolve in build order", groups(clone), [
    ["shell", "cockpit", "boom", "sheet"],
  ]);
  TestValidator.predicate(
    "restored UUIDs resolve the clone's objects",
    AutoMovieRenderCollisionSource.assemblyBuilt(clone)?.parts[2]?.part ===
      clone.getObjectByName("boom"),
  );

  // 5.
  root.add(rig);
  TestValidator.equals("detached nested member", groups(model), undefined);
  TestValidator.equals(
    "detached member has no built placement under the root",
    AutoMovieRenderCollisionSource.assemblyBuilt(model),
    undefined,
  );
  const replacement: THREE.Group = rig.clone();
  const replacementBoom: THREE.Object3D = replacement.getObjectByName("boom")!;
  replacementBoom.uuid = boom.uuid;
  replacementBoom.rotation.z = 0.3;
  model.add(replacement);
  TestValidator.equals(
    "replacement member's live motion",
    groups(model),
    articulated,
  );
  TestValidator.predicate(
    "the built placement resolves the replacement object",
    AutoMovieRenderCollisionSource.assemblyBuilt(model)?.parts[2]?.part ===
      replacementBoom,
  );
  replacement.removeFromParent();
  model.add(rig);
  const uuid: string = boom.uuid;
  boom.uuid = THREE.MathUtils.generateUUID();
  TestValidator.equals(
    "an attached member changed UUID",
    groups(model),
    undefined,
  );
  boom.uuid = uuid;

  // 6.
  function place(seconds: number): void {
    rig.position.x = 0.25 - 2.2 * seconds;
    root.updateMatrixWorld(true);
  }
  place(1);
  TestValidator.equals("clear swept endpoint", pairs(), []);
  const swept: AutoMovieRenderInspection.IPlacedSceneCollisionResult =
    AutoMovieRenderInspection.observePlacedSceneCollisionMotion({
      time: { filmTime: 1 },
      fromSeconds: 0,
      continuous: true,
      place,
      layers: (localSeconds: number) => [{ id: "main", root, localSeconds }],
      geometry,
      limits: {
        placements: 64,
        depth: 8,
        comparisons: 100_000,
        posedVertices: 100_000,
        surfaceTriangles: 1_000_000,
      },
    });
  TestValidator.predicate(
    "the boom crosses the sheet at the midpoint",
    swept.findings.some(
      (finding: IAutoMovieInspectionDiagnostics.IFinding): boolean =>
        pair(finding) === "boom | sheet" &&
        finding.witness.time?.filmTime === 0.5,
    ),
  );
  TestValidator.equals("restored endpoint groups", groups(model), articulated);
  TestValidator.equals("restored endpoint stays clear", pairs(), []);
}
