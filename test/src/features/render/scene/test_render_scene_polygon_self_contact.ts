import { AutoMovieEnginePhysicalGeometry } from "@automovie/engine";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieHumanBonePlacement,
  IAutoMovieHumanCanonicalBody,
  IAutoMovieHumanSkeleton,
  IAutoMovieInspectionDiagnostics,
  IAutoMoviePreparePhysicalGeometry,
} from "@automovie/interface";
import {
  AutoMovieRenderHumanPolygon,
  AutoMovieRenderInspection,
} from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

import type { IMotionHumanPerson } from "../../internal/people/IMotionHumanPerson";
import { MOTION_HUMAN_PEOPLE } from "../../internal/people/MOTION_HUMAN_PEOPLE";

/**
 * The placed-scene collision check skips the pairs of a polygon man's own parts
 * its contact profile never lets collide, and still compares every other pair.
 *
 * On the stored m-average person, drawn from its canonical display:
 *
 * 1. At rest, drawn with its profile, no finding pairs two of the figure's own
 *    parts, and the figure reports one excluded jointed-body row.
 * 2. At rest, drawn without a profile, a pair of each kind the profile excludes
 *    gives a finding, so the exclusion comes from the declaration alone: the
 *    head and the neck (a joint's two links), the two thighs (a pair the
 *    profile declares, their roots crossing the midline) and the fourth toe's
 *    proximal and fifth toe's distal phalanges (two parts of the toes
 *    segment).
 * 3. Drawn with its profile, the right hand placed at the chest joint gives a
 *    finding for the right hand and the chest, a pair no joint connects and the
 *    profile does not declare.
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
      return AutoMovieRenderInspection.observePlacedSceneCollisions({
        time: { filmSeconds: 0 },
        layers: [{ id: "main", root, localSeconds: 0 }],
        geometry,
        limits: {
          comparisons: 1_000_000,
          posedVertices: 10_000_000,
          surfaceTriangles: 100_000_000,
          sweptCells: 1_000,
        },
      });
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
  TestValidator.predicate(
    "the right hand at the chest joint gives a finding for the hand and the chest",
    pairs(observe(reached, true)).some(
      (pair: string): boolean =>
        pair === "chest.children[0] | rightHand.children[0]",
    ),
  );
}
