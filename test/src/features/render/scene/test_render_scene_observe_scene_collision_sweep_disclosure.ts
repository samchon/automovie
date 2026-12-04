import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieSceneCollision,
} from "@automovie/interface";
import { AutoMovieRenderInspection } from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

/**
 * Placed collision observation discloses motion without source-certified cells.
 *
 * Scenarios:
 *
 * 1. Missing cells disclose the layer and each distinct deformable group in
 *    collection order, without charging the sweep budget or requiring coverage.
 * 2. An explicitly empty list of certified cells leaves no sweep disclosure.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the different sweep coverage and budget outcomes for missing and explicitly empty cells.
 * @evidence contracts/development/testing.md#behavioral-verification Calls placed collision observation with typed, separated envelopes and checks the sweep coverage and work budget.
 * @evidence contracts/development/testing.md#independent-expectations The named groups include a repeated deformable group and a rigid group, so the expected list detects duplication, incorrect rigid disclosure and reordering.
 */
export function test_render_scene_observe_scene_collision_sweep_disclosure(): void {
  const root = new THREE.Scene();
  const firstCord: IAutoMovieSceneCollision.IGroup = {
    id: "cord-z",
    kind: "deformable-body",
  };
  const groups: IAutoMovieSceneCollision.IGroup[] = [
    firstCord,
    { id: "rigid", kind: "rigid-assembly" },
    { id: "cord-a", kind: "deformable-body" },
    firstCord,
  ];
  const parts: IAutoMovieSceneCollision.IPart[] = groups.map(
    (group, index): IAutoMovieSceneCollision.IPart => ({
      id: `part-${index}`,
      group,
      geometry: {
        kind: "envelope",
        bounds: {
          min: { x: index * 3, y: 0, z: 0 },
          max: { x: index * 3 + 1, y: 1, z: 1 },
        },
      },
    }),
  );
  const layer: AutoMovieRenderInspection.IPlacedSceneCollisionLayer = {
    id: "main",
    root,
    localSeconds: 0,
    required: true,
    opaque: new Map([[root, parts]]),
  };
  function coverage(
    sweeps: typeof layer.sweeps,
  ): IAutoMovieInspectionDiagnostics.ICoverage[] {
    const limits = {
      comparisons: 100,
      posedVertices: 0,
      surfaceTriangles: 0,
      sweptCells: 16,
    };
    const spent = { ...limits };
    const result = AutoMovieRenderInspection.observePlacedSceneCollisions({
      time: { filmTime: 0 },
      layers: [{ ...layer, sweeps }],
      geometry: {
        contact() {
          throw new Error("Separated envelopes do not need a contact query");
        },
      },
      limits,
      spent,
    });
    TestValidator.equals("sweep work spent", spent.sweptCells, 0);
    return result.coverage.filter((row) => row.basis === "swept");
  }
  const disclosures = [
    ['["main","sweeps"]', "no-certified-motion-cells"],
    ['["main","sweeps","cord-z"]', "uncertified-cord-motion"],
    ['["main","sweeps","cord-a"]', "uncertified-cord-motion"],
  ] as const;
  const expected: IAutoMovieInspectionDiagnostics.ICoverage[] = disclosures.map(
    ([key, reason]): IAutoMovieInspectionDiagnostics.ICoverage => ({
      check: "collision",
      key,
      required: false,
      success: false,
      type: "unsupported",
      reason,
      basis: "swept",
    }),
  );
  TestValidator.equals("missing cells", coverage(undefined), expected);
  TestValidator.equals("explicitly empty cells", coverage([]), []);
}
