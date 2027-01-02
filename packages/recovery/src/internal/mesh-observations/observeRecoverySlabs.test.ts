import { AutoMovieRecoveryObservation } from "../../observation/AutoMovieRecoveryObservation";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMoviePlaneFrame,
} from "@automovie/interface";
import type {
  IAutoMovieRecoverySavedSection,
  IAutoMovieRecoverySlabsInput,
  IAutoMovieRecoverySourceLineage,
} from "../contracts";

import { recoveryReasons } from "../test/recoveryReasons";
import { requireRecoveryValue } from "../test/requireRecoveryValue";
import { createRecoveryPlaneFrame } from "../mesh-measurement/createRecoveryPlaneFrame";
import { observeRecoverySlabs } from "./observeRecoverySlabs";

describe("observeRecoverySlabs", (): void => {
  /** A closed right tetrahedron; the plane z = 1 cuts one closed triangle through faces 1, 2 and 3. */
  const plane: IAutoMoviePlaneFrame = requireRecoveryValue(createRecoveryPlaneFrame([0, 0, 0], [0, 0, 1], [0, 1, 0]));
  const closed: IAutoMovieRecoverySourceLineage = {
    coordinateMm: 1,
    contourIndex: 0,
    sourceTriangleIds: [1, 2, 3],
    exactSourceTriangleIds: [1, 2, 3],
    publication: { success: true, type: "closed", loopIndex: 0, curveName: "tet" },
  };
  const saved: IAutoMovieRecoverySavedSection = {
    coordinateMm: 1,
    sourceIdentity: "source",
    sourceSelectionIdentity: "selection",
    observationIdentity: "observation",
    frame: { originMm: plane.origin, n: plane.n, u: plane.u, v: plane.v },
    exactCoordinateAliases: false,
    sourceLineage: [closed],
  };
  const input: IAutoMovieRecoverySlabsInput = {
    name: "tet",
    verticesMm: [[0, 0, 0], [3, 0, 0], [0, 3, 0], [0, 0, 3]],
    triangles: [[0, 2, 1], [0, 1, 3], [0, 3, 2], [1, 2, 3]],
    axis: [0, 0, 1],
    reference: [0, 1, 0],
    exactCoordinateAliases: false,
    sourceIdentity: "source",
    sourceSelectionIdentity: "selection",
    savedSections: [saved],
    slabPairs: [],
  };

  test("rebinds both triangular ports after an empty miss and preserves native face multiplicity", () => {
    const upper = { ...saved, coordinateMm: 2, observationIdentity: "upper",
      sourceLineage: [{ ...closed, coordinateMm: 2 }] };
    const request = { ...input, savedSections: [saved, upper], slabPairs: [{ beforeMm: 1, afterMm: 2 }] };
    const observe = AutoMovieRecoveryObservation.observeSlabs;
    const baseline = observe(request);
    assert.ok(baseline.value);
    const slab = baseline.value.slabs[0]!;
    // The base is below both planes. Each of the three remaining faces
    // contributes a quadrilateral between the two triangular end cycles.
    assert.deepEqual(slab.boundsMm, [1, 2]);
    assert.equal(slab.components.length, 1);
    assert.equal(slab.components[0]!.cycles.length, 2);
    assert.deepEqual([...slab.components[0]!.sourceTriangleIds].sort(), [1, 2, 3]);
    assert.deepEqual(slab.ports.map(({ side, status, exactSourceTriangleIds }) =>
      [side, status, [...exactSourceTriangleIds].sort()]), [
      ["before", "unique-component", [1, 2, 3]], ["after", "unique-component", [1, 2, 3]],
    ]);
    const retry = observe({ ...request, savedSections: [{ ...saved, sourceLineage: [] }, saved, upper] });
    assert.ok(!retry.success && retry.value);
    assert.deepEqual(retry.errors.map(({ path }) => path), ["$input.savedSections[0]"]);
    assert.deepEqual(retry.value.slabs, baseline.value.slabs);
    assert.deepEqual(retry.value.sections, baseline.value.sections);
    for (const ordinal of [0.25, Number.NaN, Number.MAX_SAFE_INTEGER + 1]) {
      const malformed = observe({ ...input, savedSections: [{ ...saved, sourceLineage: [{
        ...closed, publication: { success: true, type: "closed", loopIndex: ordinal, curveName: "tet" },
      }] }] });
      assert.ok(!malformed.success && malformed.value === null);
      assert.match(malformed.errors[0]!.reason, /caller curve reference/u);
    }
  });

  test("indexes faces outside the saved cut only once for both slab and contour queries", (): void => {
    for (const count of [8, 16]) {
      const reads: number[] = Array<number>(count).fill(0);
      const faces = reads.map((_, i: number): [number, number, number] => {
        const face: [number, number, number] = [4, 5, 6];
        Object.defineProperty(face, 0, {
          get(): number {
            ++reads[i]!;
            return 4;
          },
        });
        return face;
      });
      const measured: IAutoMovieRecoverySlabsInput = {
        ...input,
        verticesMm: [...input.verticesMm, [0, 0, 5], [1, 0, 5], [0, 1, 5]],
        triangles: [...input.triangles, ...faces],
      };
      const result = observeRecoverySlabs(measured);
      assert.ok(result.success);
      assert.deepEqual(result, observeRecoverySlabs(input));
      // Selection, incidence and cut admission read one corner each. The
      // interval index checks that address and reads its height once.
      for (const seen of reads) assert.ok(seen <= 5, `${seen} corner reads`);
    }
  });

  test("binds every saved section to its fresh cut and reports each phase", (): void => {
    const phases: string[] = [];
    const result = observeRecoverySlabs(input, {
      onProgress: (phase: string, done: number, total: number): void => {
        phases.push(`${phase} ${done}/${total}`);
      },
    });
    assert.ok(result.success && result.value !== null);
    assert.deepEqual([result.operator, result.type], ["source-slabs-v1", "complete"]);
    assert.deepEqual(phases, ["source-slab-cuts 0/1", "source-slab-cuts 1/1", "source-slabs 0/0"]);
    assert.deepEqual(result.value.frame, saved.frame);
    assert.deepEqual(result.value.slabs, []);
    assert.deepEqual(result.value.sections[0]?.rawContours, [
      { contourIndex: 0, closed: true, observationCount: 3, savedClosureCompared: true },
    ]);
  });

  test("reports a saved section without a published loop as partial", (): void => {
    const failed: IAutoMovieRecoverySavedSection = {
      ...saved,
      sourceLineage: [{ ...closed, publication: { success: false, type: "failed", diagnostic: "fit refused" } }],
    };
    const result = observeRecoverySlabs({ ...input, savedSections: [failed] });
    assert.deepEqual([result.success, result.type], [true, "partial"]);
  });

  test("refuses a foreign saved section and an unbound raw population", (): void => {
    const foreign = observeRecoverySlabs({ ...input, savedSections: [{ ...saved, sourceIdentity: "other" }] });
    assert.deepEqual(
      [foreign.type, recoveryReasons(foreign)],
      ["refused", ["Saved section 1 has a different caller source, selection, exact-alias policy or physical frame"]],
    );
    const unbound = observeRecoverySlabs({ ...input, savedSections: [{ ...saved, sourceLineage: [] }] });
    assert.deepEqual([unbound.type, recoveryReasons(unbound)], ["refused", ["Saved section 1: saved and raw contour counts differ"]]);
    // Another section that belongs to the source is still observed.
    const mixed = observeRecoverySlabs({
      ...input,
      savedSections: [{ ...saved, sourceIdentity: "other" }, saved],
      slabPairs: [{ beforeMm: 1, afterMm: 2 }],
    });
    assert.ok(!mixed.success);
    assert.equal(mixed.type, "partial");
    assert.deepEqual(mixed.errors.map(({ path }) => path), ["$input.savedSections[0]", "$input.slabPairs[0].afterMm"]);
    assert.deepEqual(mixed.value?.sections.map(({ coordinateMm }) => coordinateMm), [1]);
  });

  test("refuses duplicate saved planes before recutting and keeps the first admissible section", (): void => {
    let reads = 0;
    const measured: IAutoMovieRecoverySlabsInput = {
      ...input,
      triangles: input.triangles.map((triangle) => new Proxy(triangle, {
        get(target, key, receiver): unknown {
          ++reads;
          return Reflect.get(target, key, receiver);
        },
      })),
    };
    const single = observeRecoverySlabs(measured);
    const singleReads = reads;
    assert.ok(singleReads > 0);
    reads = 0;
    const duplicate = observeRecoverySlabs({
      ...measured,
      savedSections: [saved, { ...saved, observationIdentity: "other" }],
    });
    assert.equal(duplicate.type, "partial");
    assert.equal(duplicate.success, false);
    assert.deepEqual(duplicate.errors.map(({ path }) => path), ["$input.savedSections[1]"]);
    assert.match(duplicate.errors[0]!.reason, /repeats an earlier admitted plane/u);
    assert.deepEqual(duplicate.value?.sections.map(({ coordinateMm }) => coordinateMm), [1]);
    assert.equal(reads, singleReads, "the duplicate plane must not be recut");
    assert.deepEqual(single.value?.sections, duplicate.value?.sections);

    const failedFirst: IAutoMovieRecoverySavedSection = { ...saved, sourceLineage: [] };
    reads = 0;
    const recovered = observeRecoverySlabs({
      ...measured,
      savedSections: [failedFirst, saved],
    });
    assert.equal(recovered.type, "partial");
    if (recovered.success) assert.fail("expected a partial failure");
    assert.deepEqual(recovered.errors.map(({ path }) => path), ["$input.savedSections[0]"]);
    assert.deepEqual(recovered.value?.sections.map(({ coordinateMm }) => coordinateMm), [1]);
    assert.equal(reads, singleReads, "the failed plane must not be cut again for the valid retry");
    // Positive control: two distinct planes perform more boundary work than one.
    reads = 0;
    const secondPlane: IAutoMovieRecoverySavedSection = {
      ...saved,
      coordinateMm: 2,
      sourceLineage: [{
        ...closed,
        coordinateMm: 2,
        publication: { success: true, type: "closed", loopIndex: 0, curveName: "tet2" },
      }],
    };
    const distinct = observeRecoverySlabs({ ...measured, savedSections: [saved, secondPlane] });
    assert.ok(distinct.success || distinct.type === "partial");
    assert.ok(reads > singleReads, "two distinct planes must read more than one");
  });

  test("stops before work when cancelled and refuses an unresolved plane at its source", (): void => {
    const cancelled = observeRecoverySlabs(input, { cancelled: (): boolean => true });
    assert.equal(cancelled.success, false);
    assert.equal(cancelled.value, null);
    assert.deepEqual([cancelled.type, recoveryReasons(cancelled)], ["cancelled", ["Recovery cancelled at source-slab-admission"]]);
    assert.equal(cancelled.errors[0]?.path, "source-slab-admission");
    const parallel = observeRecoverySlabs({ ...input, reference: [0, 0, 2] });
    assert.ok(!parallel.success);
    assert.equal(parallel.value, null);
    assert.deepEqual([parallel.type, parallel.errors[0]?.path, recoveryReasons(parallel)], [
      "refused", "$input.reference", ["Plane reference is parallel to its normal"],
    ]);
  });

  test("retains a bound cut when cancelled before observing slabs", (): void => {
    const completed: ReturnType<typeof observeRecoverySlabs> = observeRecoverySlabs(input);
    assert.ok(completed.success);
    const controller: AbortController = new AbortController();
    const cancelled: ReturnType<typeof observeRecoverySlabs> = observeRecoverySlabs(input, {
      cancelled: (): boolean => controller.signal.aborted,
      onProgress: (phase: string, completed: number): void => {
        if (phase === "source-slab-cuts" && completed === 1) controller.abort();
      },
    });
    assert.equal(cancelled.success, false);
    assert.equal(cancelled.type, "cancelled");
    assert.equal(cancelled.errors[0]?.path, "source-slab-cuts");
    assert.deepEqual(cancelled.value?.sections.map(({ coordinateMm }) => coordinateMm), [1]);
    assert.deepEqual(cancelled.value?.slabs, []);
    assert.deepEqual(cancelled.warnings, completed.warnings);
  });
});
