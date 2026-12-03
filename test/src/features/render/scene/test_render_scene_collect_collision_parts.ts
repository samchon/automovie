import { AutoMovieEnginePhysicalGeometry } from "@automovie/engine";
import {
  AutoMovieRenderCollisionSource,
  AutoMovieRenderInspection,
  AutoMovieRenderInspectionGeometry,
} from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

/**
 * `AutoMovieRenderInspectionGeometry.collectCollisionParts` reads the visible
 * drawn objects of a placed layer as collision parts.
 *
 * Scenarios:
 *
 * 1. Two visible boxes named `left` and `right` are two parts in traversal order,
 *    and an invisible third is not read.
 * 2. A part allowance of one stops the collection and says so.
 * 3. A final instance batch or cord with 401 eligible parts omits the last at
 *    an allowance of 400. Exactly 400 eligible parts complete collection, even
 *    with a trailing withdrawn instance or zero-length segment. An eligible
 *    part after an ignored entry still counts toward truncation.
 * 4. At zero allowance, only a source with an eligible part is truncated. A
 *    cord with too few particles still contributes one unsupported part when
 *    permitted.
 * 5. Placed and motion reports defer on omission and report checked when all
 *    parts fit. The motion observer spends one allowance across both endpoints.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names visibility, traversal order, omitted and ineligible parts, and how truncation affects placed and motion coverage.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public collector with native meshes at the part boundary, then observes a placed frame and a stationary span through the public collision reports.
 * @evidence contracts/development/testing.md#independent-expectations Only visible boxes, nonzero-scale instances and nonzero-length cord segments consume the part allowance. The known ordered prefix stays the same at the limit. One omitted eligible part defers coverage, while exactly exhausting the shared allowance still completes it.
 */
export async function test_render_scene_collect_collision_parts(): Promise<void> {
  function box(name: string, x: number): THREE.Mesh {
    const mesh: THREE.Mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial(),
    );
    mesh.name = name;
    mesh.position.x = x;
    return mesh;
  }
  const root: THREE.Scene = new THREE.Scene();
  const hidden: THREE.Mesh = box("hidden", 6);
  hidden.visible = false;
  root.add(box("left", 0), box("right", 3), hidden);
  root.updateMatrixWorld(true);

  const all = AutoMovieRenderInspectionGeometry.collectCollisionParts(
    { root },
    { posedVertices: 1000 },
  );
  TestValidator.equals(
    "parts",
    all.parts.map((part): string => part.id),
    ["left", "right"],
  );
  TestValidator.equals("complete", all.truncated, false);
  const limited = AutoMovieRenderInspectionGeometry.collectCollisionParts(
    { root },
    { posedVertices: 1000, parts: 1 },
  );
  TestValidator.equals(
    "truncated",
    [limited.parts.length, limited.truncated],
    [1, true],
  );

  const geometry = await AutoMovieEnginePhysicalGeometry.prepare();
  for (const [make, prefix] of [
    [batch, "batch/instance"],
    [cord, "cord/segment"],
  ] as const) {
    for (const [count, allowance, ignored, omitted] of [
      [401, 400, undefined, true],
      [400, 400, undefined, false],
      [401, 400, 400, false],
      [402, 400, 400, true],
      [1, 0, undefined, true],
      [1, 0, 0, false],
    ] as const) {
      const scene: THREE.Scene = new THREE.Scene();
      scene.add(make(count, ignored));
      scene.updateMatrixWorld(true);
      const label: string = `${prefix} ${count}/${allowance} ignored ${ignored ?? "none"}`;
      const budget: AutoMovieRenderInspectionGeometry.ICollisionCollectionBudget =
        { posedVertices: 0, parts: allowance };
      const collected: AutoMovieRenderInspectionGeometry.IResult =
        AutoMovieRenderInspectionGeometry.collectCollisionParts(
          { root: scene },
          budget,
        );
      TestValidator.equals(
        `${label} ordered parts`,
        collected.parts.map((part): string => part.id),
        Array.from({ length: allowance }, (_, i): string => `${prefix}/${i}`),
      );
      TestValidator.equals(`${label} budget left`, budget, {
        posedVertices: 0,
        parts: 0,
      });
      TestValidator.equals(`${label} truncated`, collected.truncated, omitted);

      if (count !== 401) continue;
      const layer: AutoMovieRenderInspection.IPlacedSceneCollisionLayer = {
        id: "main",
        root: scene,
        localSeconds: 0,
        required: true,
      };
      const limits = { comparisons: 1000, posedVertices: 0, surfaceTriangles: 0 };
      const placedSpent = { ...limits, sweptCells: 0, parts: 0 };
      const placed: AutoMovieRenderInspection.IPlacedSceneCollisionResult =
        AutoMovieRenderInspection.observePlacedSceneCollisions({
          time: { filmTime: 0 },
          layers: [layer],
          geometry,
          limits: { ...limits, sweptCells: 0, parts: allowance },
          spent: placedSpent,
        });
      const layerKey: string = '["main","layer"]';
      TestValidator.equals(
        `${label} placed coverage`,
        placed.coverage.find((row): boolean => row.key === layerKey),
        {
          check: "collision",
          key: layerKey,
          required: true,
          ...(omitted
            ? { success: false, type: "deferred", reason: "part-limit" }
            : { success: true }),
        },
      );
      TestValidator.equals(`${label} placed parts spent`, placedSpent.parts, 400);

      const motionSpent = { ...limits, placements: 0, depth: 0, parts: 0 };
      const motion: AutoMovieRenderInspection.IPlacedSceneCollisionResult =
        AutoMovieRenderInspection.observePlacedSceneCollisionMotion({
          time: { filmTime: 1 },
          fromSeconds: 0,
          continuous: true,
          place: (): void => {},
          layers: (localSeconds: number) => [{ ...layer, localSeconds }],
          geometry,
          limits: { ...limits, placements: 1, depth: 0, parts: 800 },
          spent: motionSpent,
        });
      TestValidator.equals(`${label} motion coverage`, motion.coverage, [
        {
          check: "collision",
          key: '["main","motion"]',
          required: true,
          ...(omitted
            ? {
                success: false,
                type: "deferred",
                reason: "motion-subdivision-limit",
              }
            : { success: true, basis: "swept" }),
        },
      ]);
      TestValidator.equals(`${label} motion parts spent`, motionSpent.parts, 800);
    }
  }

  root.add(batch(1, 0), cord(1, 0));
  root.updateMatrixWorld(true);
  const exact: AutoMovieRenderInspectionGeometry.IResult =
    AutoMovieRenderInspectionGeometry.collectCollisionParts(
      { root },
      { posedVertices: 0, parts: 2 },
    );
  TestValidator.equals(
    "ignored sources after the allowance is spent",
    exact.truncated,
    false,
  );

  const invalid: THREE.Mesh = cord(0);
  const invalidRoot: THREE.Scene = new THREE.Scene();
  invalidRoot.add(invalid);
  invalidRoot.updateMatrixWorld(true);
  const unsupported: AutoMovieRenderInspectionGeometry.IResult =
    AutoMovieRenderInspectionGeometry.collectCollisionParts(
      { root: invalidRoot },
      { posedVertices: 0, parts: 1 },
    );
  TestValidator.equals(
    "invalid cord spends one part",
    unsupported.parts.map((part): string => part.id),
    ["cord"],
  );
  TestValidator.equals(
    "invalid cord reason",
    unsupported.reasons.get("cord"),
    "no-displayed-geometry",
  );
  TestValidator.equals("invalid cord accounted for", unsupported.truncated, false);
  TestValidator.equals(
    "invalid cord omitted at zero",
    AutoMovieRenderInspectionGeometry.collectCollisionParts(
      { root: invalidRoot },
      { posedVertices: 0, parts: 0 },
    ).truncated,
    true,
  );
}

function batch(count: number, ignored?: number): THREE.InstancedMesh {
  const mesh: THREE.InstancedMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial(),
    count + 1,
  );
  mesh.name = "batch";
  mesh.count = count;
  const matrix: THREE.Matrix4 = new THREE.Matrix4();
  for (let i: number = 0; i < count; ++i)
    mesh.setMatrixAt(i, matrix.makeTranslation(3 * i, 0, 0));
  if (ignored !== undefined) mesh.setMatrixAt(ignored, matrix.makeScale(0, 0, 0));
  return mesh;
}

function cord(count: number, ignored?: number): THREE.Mesh {
  const active: number = count - Number(ignored !== undefined);
  const radius: number = 0.1;
  const mesh: THREE.Mesh = new THREE.Mesh(
    active === 0
      ? new THREE.BufferGeometry()
      : new THREE.TubeGeometry(
          new THREE.LineCurve3(
            new THREE.Vector3(),
            new THREE.Vector3(active, 0, 0),
          ),
          active,
          radius,
        ),
    new THREE.MeshBasicMaterial(),
  );
  mesh.name = "cord";
  AutoMovieRenderCollisionSource.bindCord(mesh, {
    points: Array.from({ length: count + 1 }, (_, i): number[] => [
      i - Number(ignored !== undefined && i > ignored),
      0,
      0,
    ]).flat(),
    radius,
  });
  return mesh;
}
