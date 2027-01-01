import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryInput,
  IAutoMovieRecoveryMeshSections,
  IAutoMovieRecoverySourceLineage,
} from "../contracts";

import { AutoMovieRecoveryObservation } from "../../observation/AutoMovieRecoveryObservation";
import { extractRecoveryMeshSections } from "./extractRecoveryMeshSections";
import { recoveryCancellation } from "../cancellation/recoveryCancellation";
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

  test("keeps the saved registration after the caller reuses both input axes", () => {
    const source = structuredClone(input);
    const sections = requireRecoveryValue(extractRecoveryMeshSections(source));
    source.axis[2] = -1;
    source.reference[0] = -1;
    assert.deepEqual(sections.policy.axis, [0, 0, 1]);
    assert.deepEqual(sections.policy.reference, [1, 0, 0]);
  });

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

  function collidingStations(): IAutoMovieRecoveryInput {
    const successor: number = 1 + Number.EPSILON;
    const stepMm: number = 2 * successor;
    const vertices: [number, number, number][] = [];
    const at = (x: number, y: number, z: number): number => vertices.push([x, y, z]) - 1;
    const lowLeft: number[] = [at(0, 0, 0), at(10, 0, 0), at(0, 10, 0), at(10, 10, 0)];
    const midLeft: number[] = [at(0, 0, 1), at(10, 0, 1), at(0, 10, 1), at(10, 10, 1)];
    const midRight: number[] = [at(20, 0, 1), at(20, 10, 1)];
    const top: number[] = [at(0, 0, 2), at(10, 0, 2), at(20, 0, 2), at(0, 10, 2), at(10, 10, 2), at(20, 10, 2)];
    const quad = (a: number, b: number, c: number, d: number): [number, number, number][] => [[a, b, c], [a, c, d]];
    const triangles: [number, number, number][] = [
      ...quad(lowLeft[0]!, lowLeft[2]!, lowLeft[3]!, lowLeft[1]!),
      ...quad(lowLeft[0]!, lowLeft[1]!, midLeft[1]!, midLeft[0]!),
      ...quad(lowLeft[1]!, lowLeft[3]!, midLeft[3]!, midLeft[1]!),
      ...quad(lowLeft[3]!, lowLeft[2]!, midLeft[2]!, midLeft[3]!),
      ...quad(lowLeft[2]!, lowLeft[0]!, midLeft[0]!, midLeft[2]!),
      ...quad(midLeft[2]!, midLeft[0]!, top[0]!, top[3]!),
      ...quad(midLeft[0]!, midLeft[1]!, top[1]!, top[0]!),
      ...quad(midLeft[1]!, midLeft[3]!, top[4]!, top[1]!),
      ...quad(midLeft[3]!, midLeft[2]!, top[3]!, top[4]!),
      ...quad(top[0]!, top[1]!, top[4]!, top[3]!),
      ...quad(top[1]!, top[2]!, top[5]!, top[4]!),
      ...quad(midRight[0]!, midRight[1]!, top[5]!, top[2]!),
    ];
    return { ...input, verticesMm: vertices, triangles, stepMm, maxSections: 64 };
  }

  test("reports unrepresentable station order before observing ambiguous addresses", (): void => {
    // The half-step and the upper side of the ledge at 1 mm both
    // require the very next binary64 address above 1.
    const progress: string[] = [];
    const result = extractRecoveryMeshSections(collidingStations(), (phase: string): undefined => {
      progress.push(phase);
      return undefined;
    });
    assert.equal(result.success, false);
    assert.equal(result.value, null);
    assert.deepEqual(result.errors.map(({ path }) => path), ["$input.stepMm"]);
    assert.match(result.errors[0]!.reason, /representable strict ordering/u);
    assert.deepEqual(progress, []);
  });

  test("refuses the full colliding station plan before publishing observations", () => {
    const progress: string[] = [];
    const lineage: IAutoMovieRecoverySourceLineage[] = [];
    const result = AutoMovieRecoveryObservation.observeMesh(collidingStations(), {
      onProgress: (phase: string): void => { progress.push(phase); },
      onSourceLineage: record => { lineage.push(record); },
    });
    assert.equal(result.success, false);
    assert.equal(result.value, null);
    assert.equal(result.type, "refused");
    assert.deepEqual(result.errors.map(({ path }) => path), ["$input.stepMm"]);
    assert.deepEqual(lineage, []);
    assert.deepEqual(progress, []);
  });

  test("admits the five unique addresses but refuses the sixth before the first callback", () => {
    const source = collidingStations();
    const calls: number[] = [];
    const observe = (sectionLimit: number) => AutoMovieRecoveryObservation.observeMesh(source, {
      sectionLimit,
      onProgress: (phase, completed) => { if (phase === "sections") calls.push(completed); },
      onSourceLineage: () => { calls.push(-1); },
    });
    const failed = observe(6);
    assert.ok(!failed.success && failed.value === null);
    assert.equal(failed.type, "refused");
    assert.deepEqual(failed.errors.map(({ path }) => path), ["$input.stepMm"]);
    const noCalls: number[] = [];
    assert.deepEqual(calls, noCalls);
    const prefix = observe(5);
    assert.ok(prefix.value);
    assert.equal(prefix.type, "partial");
    assert.deepEqual(prefix.value.loft.sections.map(section => section.coordinateMm),
      [-(1 + Number.EPSILON), 0, Number.MIN_VALUE, 1, 1 + Number.EPSILON]);
    assert.equal(prefix.value.coverage?.plannedSections, 9);
    assert.deepEqual(calls.filter(n => n >= 0), [0, 1, 2, 3, 4, 5]);
    assert.ok(calls.includes(-1));
    calls.length = 0;
    assert.deepEqual(observe(6), failed);
    assert.deepEqual(calls, noCalls);
  });

  test("observes an explicitly requested prefix ending before the collision", () => {
    const progress: string[] = [];
    const prefix = extractRecoveryMeshSections(collidingStations(), (phase: string): undefined => {
      progress.push(phase);
      return undefined;
    }, 2);
    assert.equal(prefix.success, true);
    assert.ok(progress.includes("sections"));
    assert.equal(prefix.value.loft.sections.length, 2);
    assert.ok(prefix.value.coverage !== undefined && prefix.value.coverage.plannedSections > 2);
  });

  test("returns no checkpoint when cancelled after only one station", () => {
    const cancelled = extractRecoveryMeshSections(collidingStations(), (phase: string, completed: number): ReturnType<typeof recoveryCancellation> | undefined =>
      phase === "sections" && completed === 1 ? recoveryCancellation("sections") : undefined, 2);
    assert.equal(cancelled.success, false);
    assert.equal(cancelled.value, null);
    assert.deepEqual(cancelled.errors.map(({ path }) => path), ["sections"]);
  });

  test("retains the internal checkpoint when cancellation follows two valid stations", () => {
    const cancelled = extractRecoveryMeshSections(input, (phase: string, completed: number): ReturnType<typeof recoveryCancellation> | undefined =>
      phase === "sections" && completed === 2 ? recoveryCancellation("sections") : undefined);
    assert.equal(cancelled.success, false);
    assert.ok(cancelled.value !== null);
    assert.deepEqual(cancelled.errors.map(({ path }) => path), ["sections"]);
    assert.deepEqual(cancelled.value.loft.sections.map(section => section.coordinateMm), [-0.5, 0]);
    assert.equal(cancelled.value.coverage?.plannedSections, 7);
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
