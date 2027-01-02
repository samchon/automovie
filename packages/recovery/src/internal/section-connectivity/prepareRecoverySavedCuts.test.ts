import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMoviePlaneFrame,
} from "@automovie/interface";
import type {
  IAutoMovieMeshPlaneContour,
  IAutoMovieRecoverySavedSection,
  IAutoMovieRecoverySourceLineage,
} from "../contracts";

import { recoveryCancellation } from "../cancellation/recoveryCancellation";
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

  test("replays empty limits on either side and refuses a forged single-face contact", (): void => {
    const solid: recoveryLevelSolids.ISolid = {
      vertices: [[0, 0, 0], [2, 0, 0], [0, 2, 2]], triangles: [[0, 1, 2]],
    };
    const cut = recut(solid, true);
    const saved = save(arch)[0]!;
    const empty = (coordinateMm: number): IAutoMovieRecoverySavedSection =>
      ({ ...saved, coordinateMm, sourceLineage: [] });
    for (const height of [0, 2]) {
      const result = cut(empty(height), () => undefined);
      assert.ok(result.bound.success);
      assert.deepEqual(result.contours, []);
    }
    const contact = (coordinateMm: number): IAutoMovieRecoverySavedSection => ({
      ...empty(coordinateMm),
      sourceLineage: [{ coordinateMm, contourIndex: 0, sourceTriangleIds: [0], exactSourceTriangleIds: [0],
        publication: { success: false, type: "degenerate" } }],
    });
    assert.equal(cut(contact(1), () => undefined).bound.success, false);
    const tip = cut(contact(2), () => undefined);
    assert.ok(tip.bound.success);
    assert.deepEqual(tip.contours[0]!.pts.map(({ p }) => p), [[0, 2, 2]]);
    const valid: IAutoMovieRecoverySavedSection = {
      ...empty(1), sourceLineage: [{ ...contact(1).sourceLineage[0]!,
        publication: { success: true, type: "open", reportIndex: 0, curveName: "line" } }],
    };
    assert.equal(cut(empty(1), () => undefined).bound.success, false);
    let polls = 0;
    const interrupted = cut(valid, () => {
      ++polls;
      return recoveryCancellation("retry");
    });
    assert.ok(!interrupted.bound.success);
    assert.deepEqual(interrupted.bound.errors.map(({ kind }) => kind), ["cancelled"]);
    assert.equal(polls, 1);
    const retry = cut(valid, () => undefined);
    assert.ok(retry.bound.success);
    assert.deepEqual(retry, recut(solid, true)(valid, () => undefined));
    assert.deepEqual(retry.contours[0]!.pts.map(({ p }) => p).sort(), [[0, 1, 1], [1, 1, 1]]);
    assert.deepEqual(retry.contours[0]!.orderedSegments?.map(({ sourceTriangleIds }) => sourceTriangleIds), [[0]]);
    // A failed raw return used to alias the cached in-plane array. Empty
    // it and insert a poisoned contact before the immediate same-plane retry.
    const failed = cut(empty(1), () => undefined);
    assert.equal(failed.bound.success, false);
    const noContours: IAutoMovieMeshPlaneContour[] = [];
    assert.deepEqual(failed.contours, noContours);
    const poison = structuredClone(retry.contours[0]!);
    poison.pts.length = 0;
    failed.contours.splice(0, failed.contours.length, poison);
    const fresh = recut(solid, true)(valid, () => undefined);
    assert.deepEqual(cut(valid, () => undefined), fresh);
    failed.contours.length = 0;
    assert.deepEqual(cut(valid, () => undefined), fresh);
    for (const contourIndex of [0.5, Number.NaN, 4294967294])
      assert.equal(cut({ ...valid, sourceLineage: [{ ...valid.sourceLineage[0]!, contourIndex }] }, () => undefined).bound.success, false);
  });

  test("matches disconnected contours bijectively and restores order after foreign lineage", (): void => {
    const saved = save(arch).find(({ sourceLineage }) => sourceLineage.length === 2)!;
    const cut = recut(arch, true);
    const swapped = saved.sourceLineage.map((row, i) => ({ ...row, contourIndex: 1 - i }));
    const reverse = { ...saved, sourceLineage: swapped };
    const replay = cut(reverse, () => undefined);
    assert.ok(replay.bound.success);
    assert.deepEqual(replay.contours.map((c) => c.exactSourceTriangleIds),
      [swapped[1]!.exactSourceTriangleIds, swapped[0]!.exactSourceTriangleIds]);
    assert.equal(cut({ ...saved, sourceLineage: [swapped[0]!, { ...swapped[0]!, contourIndex: 0 }] },
      () => undefined).bound.success, false);
    assert.deepEqual(cut(saved, () => undefined), recut(arch, true)(saved, () => undefined));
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
