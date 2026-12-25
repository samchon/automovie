import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryInput,
  IAutoMovieRecoveryMeshSections,
  IAutoMovieRecoverySourceLineage,
} from "@automovie/interface";

import { extractRecoveryMeshSections } from "./extractRecoveryMeshSections";
import { requireRecoveryValue } from "../test/requireRecoveryValue";

describe("extractRecoveryMeshSections", (): void => {
  /** A closed right tetrahedron with outward faces, swept 3 mm along +z. */
  const input: IAutoMovieRecoveryInput = {
    verticesMm: [[0, 0, 0], [3, 0, 0], [0, 3, 0], [0, 0, 3]],
    triangles: [[0, 2, 1], [0, 1, 3], [0, 3, 2], [1, 2, 3]],
    axis: [0, 0, 1],
    reference: [1, 0, 0],
    stepMm: 1,
    toleranceMm: 0.01,
    chordToleranceMm: 0.01,
    maxSections: 32,
    maxSpans: 16,
    exactCoordinateAliases: false,
    sourceOrientationSign: 1,
    cornerDegrees: 45,
  };

  test("cuts mid-step stations and both sides of the flat foot, and ends in the apex", (): void => {
    const sections: IAutoMovieRecoveryMeshSections = requireRecoveryValue(extractRecoveryMeshSections(input));
    const stations: number[] = sections.loft.sections.map((section): number => section.coordinateMm);
    // The solid is cut half a step beyond both ends, on both sides of its flat foot (z = 0) and
    // at every half step. Its apex (z = 3) is a point, which no cut has to surround.
    assert.deepEqual(stations, [-0.5, 0, Number.MIN_VALUE, 0.5, 1.5, 2.5, 3.5]);
    assert.deepEqual(
      sections.loft.sections.map((section): number => section.loops.length),
      [0, 0, 1, 1, 1, 1, 0],
    );
    assert.deepEqual(sections.levels, [{ coordinateMm: 0, beforeMm: 0, afterMm: Number.MIN_VALUE }]);
    assert.deepEqual(
      sections.loft.events.map(({ coordinateMm, kind, terminal }) => [coordinateMm, kind, terminal]),
      [[3, "maximum", [0, 0, 3]]],
    );
    assert.deepEqual([sections.topologyGaps, sections.unconsumedEvents], [[], []]);
    assert.equal(sections.reports.length, stations.length);
    assert.equal(sections.policy.stepMm, input.stepMm);
  });

  test("reports progress per phase, nondecreasing and ending at each phase total", (): void => {
    const progress: Map<string, [number, number][]> = new Map();
    const sections: IAutoMovieRecoveryMeshSections = requireRecoveryValue(extractRecoveryMeshSections(input, (phase: string, completed: number, total: number): undefined => {
      progress.set(phase, [...(progress.get(phase) ?? []), [completed, total]]);
    }));
    const reported = progress.get("sections") ?? [];
    assert.deepEqual(reported[0], [0, sections.loft.sections.length]);
    assert.deepEqual(reported[reported.length - 1], [sections.loft.sections.length, sections.loft.sections.length]);
    for (const rows of progress.values())
      for (let k: number = 1; k < rows.length; k++) assert.ok(rows[k - 1][0] <= rows[k][0]);
  });

  test("leaves out a triangle with a missing corner and keeps the source numbers of the others", (): void => {
    const faces: number[][] = [];
    const broken = extractRecoveryMeshSections(
      { ...input, triangles: [[0, 2, 4], ...input.triangles] },
      undefined,
      undefined,
      (record: IAutoMovieRecoverySourceLineage): undefined => {
        faces.push([...record.sourceTriangleIds]);
      },
    );
    assert.equal(broken.success, false);
    assert.deepEqual(broken.errors.map(({ path }) => path), ["$input.triangles[0][2]"]);
    const whole: number[][] = [];
    const sections: IAutoMovieRecoveryMeshSections = requireRecoveryValue(extractRecoveryMeshSections(
      input,
      undefined,
      undefined,
      (record: IAutoMovieRecoverySourceLineage): undefined => {
        whole.push([...record.sourceTriangleIds]);
      },
    ));
    assert.deepEqual(broken.value, sections);
    assert.ok(whole.length > 0);
    assert.deepEqual(faces, whole.map((ids: number[]): number[] => ids.map((id: number): number => id + 1)));
  });

  test("goes on with the stated default of a limit without a meaning and names it", (): void => {
    const cases: readonly [Partial<IAutoMovieRecoveryInput>, Partial<IAutoMovieRecoveryInput>][] = [
      [{ stepMm: 0 }, { stepMm: 10 }],
      [{ cornerDegrees: 180 }, { cornerDegrees: 45 }],
      [{ maxSections: 1 }, { maxSections: 0x7fffffff }],
      [{ toleranceMm: -1 }, { toleranceMm: 1 }],
    ];
    for (const [stated, assumed] of cases) {
      const [name] = Object.keys(stated);
      const settled = extractRecoveryMeshSections({ ...input, ...stated });
      const meant = extractRecoveryMeshSections({ ...input, ...assumed });
      assert.ok(!settled.success);
      assert.equal(settled.errors[0]?.path, `$input.${name}`);
      assert.deepEqual(settled.errors.slice(1), meant.success ? [] : meant.errors);
      assert.deepEqual(settled.value, meant.value, name);
    }
    const unlimited = extractRecoveryMeshSections(input, undefined, 1);
    assert.ok(!unlimited.success);
    assert.deepEqual(unlimited.errors.map(({ path }) => path), ["$input.sectionLimit"]);
    assert.deepEqual(unlimited.value, requireRecoveryValue(extractRecoveryMeshSections(input)));
  });

  test("refuses a flat sweep and reports undecided on exhausted station budgets", (): void => {
    const cases = [
      [extractRecoveryMeshSections({ ...input, axis: [1, 1, 1], reference: [1, -1, 0], verticesMm: [[0, 0, 0], [1, -1, 0], [0, 1, -1], [1, 0, -1]] }), "admission", /no representable physical extent/u],
      [extractRecoveryMeshSections({ ...input, maxSections: 2 }), "undecided", /station budget exhausted/u],
      [extractRecoveryMeshSections({ ...input, triangles: [[0, 2, 4]] }), "admission", /Valid source triangle addresses/u],
    ] as const;
    for (const [stopped, kind, reason] of cases) {
      assert.equal(stopped.success, false);
      assert.equal(stopped.errors[0]?.kind, kind);
      assert.match(stopped.errors[0]!.reason, reason);
      assert.equal(stopped.value, null);
    }
  });
});
