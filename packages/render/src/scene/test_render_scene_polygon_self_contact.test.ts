import { AutoMovieEnginePhysicalGeometry } from "@automovie/engine";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieHumanBonePlacement,
  IAutoMovieHumanCanonicalBody,
  IAutoMovieHumanSkeleton,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionLegendEntry,
  IAutoMoviePreparePhysicalGeometry,
} from "@automovie/interface";
import {
  AutoMovieRenderHumanPolygon,
  AutoMovieRenderInspection,
  AutoMovieRenderInspectionOverlay,
  type IAutoMovieRenderInspectionDiagnosticOverlay,
} from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import type { IMotionHumanPerson } from "../../../../tooling/test-runner/src/support/people/IMotionHumanPerson";
import { MOTION_HUMAN_PEOPLE } from "../../../../tooling/test-runner/src/support/people/MOTION_HUMAN_PEOPLE";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * The placed-scene collision check skips the pairs of a polygon man's own parts
 * its contact profile never lets collide, and still compares every other pair.
 *
 * Scenarios on the stored m-average person, drawn from its canonical display:
 *
 * 1. At rest, drawn with its profile, no finding pairs two of the figure's own
 *    parts, and the figure reports one excluded jointed-body row.
 * 2. At rest, drawn without a profile, a pair of each kind the profile excludes
 *    gives a finding, so the exclusion comes from the declaration alone: the
 *    head and the neck (a joint's two links), the two thighs (a pair the
 *    profile declares, their roots crossing the midline) and the fourth toe's
 *    proximal and fifth toe's distal phalanges (two parts of the toes
 *    segment).
 * 3. Drawn with its profile, the right hand at the chest joint penetrates the
 *    chest past the body's 10 mm skin give. Its confirmed witness lies on one
 *    drawn surface at the measured depth from the other. The review overlay
 *    draws a red cube centred on that witness at its film second.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the neutral and excluded pairs, the skin give, and what the self-penetration witness draws.
 * @evidence contracts/development/testing.md#behavioral-verification Observes the canonical polygon meshes in a placed scene and paints the resulting hand and chest receipt through the production diagnostic overlay.
 * @evidence contracts/development/testing.md#independent-expectations The profile's 10 mm give sets the minimum confirmed depth. Closest points on the actual drawn triangles verify the witness distance independently of the signed query. The overlay's stated 50 mm cube bounds fix its size and centre.
 */
export async function test_render_scene_polygon_self_contact(): Promise<void> {
  const person: IMotionHumanPerson = MOTION_HUMAN_PEOPLE["m-average"];
  const body: IAutoMovieHumanCanonicalBody.IBody =
    AutoMovieHumanCanonicalBody.prepare(person.params, {
      mass: person.mass,
      id: "m-average",
    });
  const rest: Pick<IAutoMovieHumanSkeleton.IOutput, "bones" | "posed"> =
    AutoMovieHumanCanonicalBody.display(body);
  const geometry: IAutoMoviePreparePhysicalGeometry.IQueries =
    await AutoMovieEnginePhysicalGeometry.prepare();

  function observe(
    posed: readonly IAutoMovieHumanBonePlacement[],
    profile: boolean,
    inspect?: (
      scene: THREE.Scene,
      drawing: AutoMovieRenderHumanPolygon.IDrawing,
      result: AutoMovieRenderInspection.IPlacedSceneCollisionResult,
    ) => void,
  ): AutoMovieRenderInspection.IPlacedSceneCollisionResult {
    const drawing: AutoMovieRenderHumanPolygon.IDrawing =
      AutoMovieRenderHumanPolygon.build(
        { bones: rest.bones, posed: [...posed] },
        profile ? { profile: body.profile } : {},
      );
    try {
      const root: THREE.Scene = new THREE.Scene();
      root.add(drawing.object);
      root.updateMatrixWorld(true);
      const result: AutoMovieRenderInspection.IPlacedSceneCollisionResult =
        AutoMovieRenderInspection.observePlacedSceneCollisions({
          time: { filmTime: 0 },
          layers: [{ id: "main", root, localSeconds: 0 }],
          geometry,
          limits: {
            comparisons: 1_000_000,
            posedVertices: 10_000_000,
            surfaceTriangles: 100_000_000,
            sweptCells: 1_000,
          },
        });
      inspect?.(root, drawing, result);
      return result;
    } finally {
      drawing.dispose();
    }
  }
  function pairs(
    result: AutoMovieRenderInspection.IPlacedSceneCollisionResult,
  ): string[] {
    return result.findings.map(
      (finding: IAutoMovieInspectionDiagnostics.IFinding): string =>
        (finding.paths ?? [])
          .map((path: string): string => path.split("human.polygon.").pop()!)
          .sort((a: string, b: string): number => a.localeCompare(b))
          .join(" | "),
    );
  }

  // 1. At rest with the profile.
  const declared: AutoMovieRenderInspection.IPlacedSceneCollisionResult =
    observe(rest.posed, true);
  TestValidator.equals(
    "at rest with its profile, no pair of the figure's own parts is a finding",
    pairs(declared),
    [],
  );
  TestValidator.equals(
    "the figure reports one excluded jointed-body row",
    declared.coverage.filter(
      (row: IAutoMovieInspectionDiagnostics.ICoverage): boolean =>
        row.success === false &&
        row.type === "excluded" &&
        row.reason === "jointed-body",
    ).length,
    1,
  );

  // 2. At rest without the profile.
  const undeclared: string[] = pairs(observe(rest.posed, false));
  for (const [label, pair] of [
    ["a joint's two links", "head.children[0] | neck.children[0]"],
    ["a declared pair", "leftUpperLeg.children[0] | rightUpperLeg.children[0]"],
    [
      "two parts of one segment",
      "leftToe4Proximal.children[0] | leftToe5Distal.children[0]",
    ],
  ] as const)
    TestValidator.predicate(
      `at rest without a profile, ${label} gives a finding (${pair})`,
      undeclared.includes(pair),
    );

  // 3. The right hand at the chest joint, with the profile.
  const chest: IAutoMovieHumanBonePlacement = rest.posed.find(
    (placement: IAutoMovieHumanBonePlacement): boolean =>
      placement.bone === "chest",
  )!;
  const reached: IAutoMovieHumanBonePlacement[] = rest.posed.map(
    (placement: IAutoMovieHumanBonePlacement): IAutoMovieHumanBonePlacement =>
      placement.bone === "rightHand"
        ? { ...placement, position: [...chest.position] }
        : placement,
  );
  observe(reached, true, (scene, drawing, result) => {
    const prefix: string = "human.polygon/human.polygon.surface/human.polygon.";
    const paths: string[] = [
      `${prefix}chest.children[0]`,
      `${prefix}rightHand.children[0]`,
    ];
    const key: string = JSON.stringify(["main", "frame", ...paths]);
    const finding: IAutoMovieInspectionDiagnostics.IFinding | undefined =
      result.findings.find((entry) => entry.key === key);
    TestValidator.equals(
      "the placed hand and chest of one actor give a confirmed error",
      [
        finding?.check,
        finding?.code,
        finding?.category,
        finding?.confidence,
        finding?.paths,
      ],
      ["collision", "scene-penetration", "error", "confirmed", paths],
    );
    const { time, point, measurements } = finding!.witness;
    const separation: IAutoMovieInspectionDiagnostics.IMeasurement | undefined =
      measurements?.find((entry) => entry.name === "separation");
    TestValidator.predicate(
      "the located sample exceeds the 10 mm skin give",
      time?.filmTime === 0 &&
        point !== undefined &&
        separation?.unit === "m" &&
        typeof separation.value === "number" &&
        separation.value < -0.01,
    );
    const witness: THREE.Vector3 = new THREE.Vector3(
      point!.x,
      point!.y,
      point!.z,
    );
    const chestDistance: number = distanceToSurface(
      drawing.parts.get("chest")!,
      witness,
    );
    const handDistance: number = distanceToSurface(
      drawing.parts.get("rightHand")!,
      witness,
    );
    TestValidator.predicate(
      "one drawn surface contains the witness and the other is one measured depth away",
      nclose(Math.min(chestDistance, handDistance), 0, 1e-6) &&
        nclose(
          Math.max(chestDistance, handDistance),
          -Number(separation!.value),
          1e-6,
        ),
    );

    const overlay: IAutoMovieRenderInspectionDiagnosticOverlay =
      AutoMovieRenderInspectionOverlay.createDiagnosticOverlay();
    try {
      const legend: IAutoMovieInspectionLegendEntry[] = overlay.render({
        scene,
        diagnostics: {
          scope: "main",
          time: { filmTime: 0 },
          findings: [finding!],
          coverage: result.coverage,
        },
        width: 640,
        height: 360,
        stroke: 2,
        render: (): void => {
          const lines: THREE.Object3D | undefined =
            scene.children.at(-1)?.children[0];
          TestValidator.predicate(
            "the overlay adds a drawable stroke batch",
            lines instanceof THREE.Mesh,
          );
          const geometry: THREE.BufferGeometry = (lines as THREE.Mesh).geometry;
          const color = geometry.getAttribute("instanceColorStart");
          const bounds: THREE.Box3 = new THREE.Box3().setFromObject(lines!);
          TestValidator.predicate(
            "the receipt paints twelve red edges in a 50 mm cube at the witness",
            color.count === 12 &&
              vclose(
                { x: color.getX(0), y: color.getY(0), z: color.getZ(0) },
                { x: 1, y: 0, z: 0 },
              ) &&
              vclose(bounds.getCenter(new THREE.Vector3()), witness, 1e-6) &&
              vclose(
                bounds.getSize(new THREE.Vector3()),
                { x: 0.05, y: 0.05, z: 0.05 },
                1e-6,
              ),
          );
        },
      });
      TestValidator.equals("one red production-error legend entry", legend, [
        { label: "production error", color: 0xff0000, count: 1 },
      ]);
      TestValidator.equals(
        "the overlay detaches after drawing",
        scene.children.length,
        1,
      );
    } finally {
      overlay.dispose();
    }
  });
}

/** Unsigned world-space distance to the polygon module's drawn triangles. */
function distanceToSurface(mesh: THREE.Mesh, point: THREE.Vector3): number {
  const indices: THREE.BufferAttribute = mesh.geometry.getIndex()!;
  const triangle: THREE.Triangle = new THREE.Triangle();
  const closest: THREE.Vector3 = new THREE.Vector3();
  let squared: number = Infinity;
  for (let i: number = 0; i < indices.count; i += 3) {
    mesh.getVertexPosition(indices.getX(i), triangle.a).applyMatrix4(
      mesh.matrixWorld,
    );
    mesh.getVertexPosition(indices.getX(i + 1), triangle.b).applyMatrix4(
      mesh.matrixWorld,
    );
    mesh.getVertexPosition(indices.getX(i + 2), triangle.c).applyMatrix4(
      mesh.matrixWorld,
    );
    squared = Math.min(
      squared,
      triangle.closestPointToPoint(point, closest).distanceToSquared(point),
    );
  }
  return Math.sqrt(squared);
}
