import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMoviePlaneFrame,
} from "@automovie/interface";
import type {
  IAutoMovieRecoverySavedSection,
  IAutoMovieRecoverySourceLineage,
} from "../contracts";

import { prepareRecoveryMeshIncidence } from "../chart-topology/prepareRecoveryMeshIncidence";
import { observeRecovery } from "../mesh-observations/observeRecovery";
import { recoveryLevelSolids } from "../test/recovery/recoveryLevelSolids";
import { prepareRecoverySavedCuts } from "./prepareRecoverySavedCuts";

describe("prepareRecoverySavedCuts", (): void => {
  const frame: IAutoMoviePlaneFrame = { origin: [0, 0, 0], n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] };
  /** Sweep a solid and give every section with its records as a caller saves it. */
  function save(solid: recoveryLevelSolids.ISolid): IAutoMovieRecoverySavedSection[] {
    const sourceLineage: IAutoMovieRecoverySourceLineage[] = [];
    const observed: ReturnType<typeof observeRecovery> = observeRecovery({
      verticesMm: solid.vertices,
      triangles: solid.triangles,
      axis: [0, 0, 1],
      reference: [1, 0, 0],
      stepMm: 10,
      toleranceMm: 0.2,
      chordToleranceMm: 0.2,
      maxSections: 256,
      maxSpans: 256,
      exactCoordinateAliases: false,
      sourceOrientationSign: 1,
      cornerDegrees: 30,
    }, { onSourceLineage: (record: IAutoMovieRecoverySourceLineage): void => { sourceLineage.push(record); } });
    assert.ok(observed.success && observed.value !== null);
    return observed.value.loft.sections.map(({ coordinateMm }): IAutoMovieRecoverySavedSection => ({
      coordinateMm,
      sourceIdentity: "source",
      sourceSelectionIdentity: "selection",
      observationIdentity: "observation",
      exactCoordinateAliases: false,
      frame: { originMm: frame.origin, n: frame.n, u: frame.u, v: frame.v },
      sourceLineage: sourceLineage.filter((record: IAutoMovieRecoverySourceLineage): boolean => record.coordinateMm === coordinateMm),
    }));
  }
  function recut(solid: recoveryLevelSolids.ISolid, ordered: boolean): ReturnType<typeof prepareRecoverySavedCuts> {
    return prepareRecoverySavedCuts(
      prepareRecoveryMeshIncidence({ triangles: solid.triangles, exactCoordinateAliases: false }, solid.vertices),
      solid.vertices.map(([, , z]): number => z),
      frame,
      ordered,
    );
  }

  const arch: recoveryLevelSolids.ISolid = recoveryLevelSolids.grid([0, 20, 60, 80], [0, 20], [0, 60, 80], (i, _j, k) => k === 1 || i !== 1);

  test("finds every section of a sweep again, also both sides of a flat step", (): void => {
    for (const solid of [arch, recoveryLevelSolids.fork(3, 12), recoveryLevelSolids.torus(24, 12, 40, 12)]) {
      const cut = recut(solid, true);
      for (const saved of save(solid)) {
        const { bound, contours } = cut(saved, (): undefined => undefined);
        assert.ok(bound.success, `${saved.coordinateMm}`);
        assert.equal(contours.length, saved.sourceLineage.length);
        for (const [i, contour] of contours.entries()) {
          assert.deepEqual(contour.exactSourceTriangleIds, saved.sourceLineage[i]!.exactSourceTriangleIds);
          assert.equal(contour.orderedSegments?.length, contour.closed ? contour.pts.length : contour.pts.length - 1);
        }
      }
    }
  });

  test("refuses a section whose faces no cut of the source has", (): void => {
    const [, , above] = save(arch);
    assert.equal(above!.sourceLineage.length, 2);
    const foreign: IAutoMovieRecoverySavedSection = {
      ...above!,
      sourceLineage: above!.sourceLineage.map((record: IAutoMovieRecoverySourceLineage): IAutoMovieRecoverySourceLineage => ({
        ...record,
        exactSourceTriangleIds: record.exactSourceTriangleIds!.slice(1),
      })),
    };
    assert.equal(recut(arch, false)(foreign, (): undefined => undefined).bound.success, false);
  });
});
