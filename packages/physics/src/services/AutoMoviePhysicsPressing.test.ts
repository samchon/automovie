import type { IAutoMovieRigMaterial } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsPressing } from "./AutoMoviePhysicsPressing";

describe("How deep a load presses matter", (): void => {
  const TOLERANCE: number = 1e-12;
  /** Pressed with a face of a hundredth of a square metre: 2 cm at 10 kPa and 3 cm at 30 kPa. */
  const sand: IAutoMovieRigMaterial = { id: "sand", pressed: { area: 0.01, rows: [{ force: 100, depth: 0.02 }, { force: 300, depth: 0.03 }], greatest: 0.05, keeps: 0.75 } };
  const rubber: IAutoMovieRigMaterial = { id: "rubber", compliance: 1e-5, maximumCompression: 0.004 };
  function press(force: number, area: number, other: IAutoMovieRigMaterial | null = null): ReturnType<typeof AutoMoviePhysicsPressing.press> {
    return AutoMoviePhysicsPressing.press({ materials: [sand, other], force, area });
  }
  function near(found: readonly number[], wanted: readonly number[]): void {
    assert.ok(found.every((value, side) => Math.abs(value - wanted[side]) < TOLERANCE), `${found} instead of ${wanted}`);
  }

  test("restores depths, retained compression and findings after row and load edits", () => {
    const rows = [{ force: 100, depth: 0.02 }, { force: 300, depth: 0.03 }];
    const layer = { id: "sand", pressed: { area: 0.01, rows, greatest: 0.05, keeps: 0.75 } };
    const request = { materials: [layer, null] as const, force: 200, area: 0.01 };
    const initial = AutoMoviePhysicsPressing.press(request);
    for (const [depth, force] of [[0.04, 200], [0.04, 500], [0.03, 200]] as const) {
      rows[1]!.depth = depth;
      request.force = force;
      const measured = AutoMoviePhysicsPressing.press(request);
      assert.deepEqual(measured, AutoMoviePhysicsPressing.press(structuredClone(request)));
      const expected = force === 500 ? 0.05 : (depth + 0.02) / 2;
      near(measured.value.depths, [expected, 0]);
      near(measured.value.stays, [0.75 * expected, 0]);
      assert.equal(measured.success, force === 200);
      if (depth === 0.03) assert.deepEqual(measured, initial);
    }
  });

  test("skips unloaded rows and locates the deeper end of a plateau by bisection", () => {
    for (const n of [64, 128]) {
      let reads: number = 0;
      const rows = Array.from({ length: n }, (_, i) => ({
        get force() { ++reads; return Math.floor(i / 2) + 1; },
        depth: (i + 1) / n,
      }));
      const material = { id: "layers", pressed: { area: 1, rows, greatest: 1, keeps: 0.5 } };
      const materials = [material, rubber] as const;
      const unloaded = AutoMoviePhysicsPressing.press({ materials, force: 0, area: 1 });
      assert.deepEqual(unloaded.value.depths, [0, 0]);
      assert.equal(reads, 0);
      const loaded = AutoMoviePhysicsPressing.press({ materials, force: n / 4, area: 1 });
      assert.equal(loaded.value.depths[0], 0.5);
      assert.equal(loaded.value.stays[0], 0.25);
      assert.ok(reads <= Math.ceil(Math.log2(n)) + 4, String(reads));
    }
  });

  test("the depth follows the pressure and not the load, and its stated share stays", (): void => {
    for (const area of [0.005, 0.02, 1]) {
      const read = press(20_000 * area, area);
      assert.ok(read.success);
      near(read.value.depths, [0.025, 0]);
      near(read.value.stays, [0.025 * 0.75, 0]);
    }
  });

  test("a side without rows gives way by its compliance, up to its greatest compression, and comes back", (): void => {
    near(press(200, 0.02, rubber).value.depths, [0.02, 0.002]);
    const read = press(600, 0.06, rubber);
    near(read.value.depths, [0.02, 0.004]);
    near(read.value.stays, [0.015, 0]);
  });

  test("a load beyond the measured rows goes on as steeply, ends at the greatest depth and is told", (): void => {
    for (const [pressure, depth] of [[50_000, 0.04], [500_000, 0.05]]) {
      const read = press(pressure * 0.01, 0.01);
      assert.deepEqual(read.success ? [] : read.errors.map(({ kind }) => kind), ["range"]);
      near(read.value.depths, [depth, 0]);
    }
  });

  /** Matter that keeps nothing, with one row for each force and depth. */
  function layers(area: number, rows: readonly (readonly [force: number, depth: number])[]): IAutoMovieRigMaterial {
    return { id: "layers", pressed: { area, rows: rows.map(([force, depth]) => ({ force, depth })), greatest: 0.05 } };
  }

  test("tells a pressure just below a plateau from the plateau, where quotients or products round alike", (): void => {
    const least: number = Number.EPSILON;
    // A third is not a binary number, and the greater area moves the quotient by less than the rounding.
    assert.equal(5 / (15 + 8 * least), 5 / 15);
    // The square of 1 + e is 1 + 2 e + e e, and its last term is rounded away.
    assert.equal((1 + least) * (1 + least), 1 + 2 * least);
    for (const [face, row, force, area, depth] of [
      [3, 1, 5, 15 + 8 * least, 0.01],
      [3, 1, 5, 15, 0.02],
      [1, 1 + least, 1 + 2 * least, 1 + least, 0.01],
      [1, 1 + least, 1 + least, 1, 0.02],
    ] as const) {
      const material = layers(face, [[row, 0.01], [row, 0.02], [2 * row, 0.03]]);
      const read = AutoMoviePhysicsPressing.press({ materials: [material, rubber], force, area });
      assert.ok(read.success);
      near([read.value.depths[0]], [depth]);
    }
  });

  test("reads the rows by the pressure where a load times an area leaves the numbers", (): void => {
    for (const [unit, face, product] of [[1e200, 1e150, Infinity], [1e-200, 1e-150, 0]] as const) {
      assert.equal(unit * face, product);
      const material = layers(face, [[unit, 0.01], [3 * unit, 0.03]]);
      const load = (force: number): ReturnType<typeof AutoMoviePhysicsPressing.press> =>
        AutoMoviePhysicsPressing.press({ materials: [material, { id: "stone" }], force, area: 2 * face });
      // Twice the pressure of the first row lies halfway to the second one.
      const between = load(4 * unit);
      assert.ok(between.success);
      near(between.value.depths, [0.02, 0]);
      const beyond = load(16 * unit);
      assert.deepEqual(beyond.success ? [] : beyond.errors.map(({ kind }) => kind), ["range"]);
      near(beyond.value.depths, [0.05, 0]);
    }
  });

  test("matter whose last rows bear one force gives way to its greatest depth at that force", (): void => {
    const material = layers(1, [[1, 0.01], [2, 0.02], [2, 0.03]]);
    // The course goes on as steeply as between the last two rows, so no greater force is needed.
    for (const [force, depth, kinds] of [
      [2 - Number.EPSILON, 0.02, []],
      [2, 0.05, []],
      [2 + 2 * Number.EPSILON, 0.05, ["range"]],
    ] as const) {
      const read = AutoMoviePhysicsPressing.press({ materials: [material, { id: "stone" }], force, area: 1 });
      assert.deepEqual(read.success ? [] : read.errors.map(({ kind }) => kind), kinds);
      near(read.value.depths, [depth, 0]);
    }
  });

  test("without a load nothing gives way, and a load without an area is told", (): void => {
    near(press(0, 0.01).value.depths, [0, 0]);
    const read = press(100, 0);
    assert.equal(read.success, false);
    near(read.value.depths, [0.05, 0]);
  });

  test("a side of which nobody states the matter is told under a load, and a rigid one is not", (): void => {
    const told = (materials: AutoMoviePhysicsPressing.IProps["materials"], force: number): readonly unknown[] => {
      const read = AutoMoviePhysicsPressing.press({ materials, force, area: 0.01 });
      assert.ok(read.success);
      near(read.value.depths, materials.map((one) => (one === sand && force > 0 ? 0.02 : 0)));
      return (read.warnings ?? []).map(({ kind, value }) => [kind, value]);
    };
    const rigid: IAutoMovieRigMaterial = { id: "stone" };
    assert.deepEqual(told([sand, null], 100), [["missing", 1]]);
    assert.deepEqual(told([null, sand], 100), [["missing", 0]]);
    assert.deepEqual(told([null, null], 100), [["missing", 0], ["missing", 1]]);
    assert.deepEqual(told([sand, rigid], 100), []);
    assert.deepEqual(told([sand, null], 0), []);
  });

  test("refuses negative or non-finite load and rescales depths and stays by force and length units", (): void => {
    for (const bad of [-50, Number.POSITIVE_INFINITY]) {
      const read = press(bad, 0.01, rubber);
      assert.equal(read.success, false);
      assert.equal(read.errors[0]?.kind, "range");
      near(read.value.depths, [0, 0]);
      near(read.value.stays, [0, 0]);
    }
    const sF: number = 3.2;
    const sL: number = 2.5;
    const scaledSand: IAutoMovieRigMaterial = {
      id: "sand-scaled",
      pressed: {
        area: sand.pressed!.area * sL * sL,
        rows: sand.pressed!.rows.map(({ force, depth }) => ({ force: force * sF, depth: depth * sL })),
        greatest: sand.pressed!.greatest * sL,
        keeps: sand.pressed!.keeps,
      },
    };
    const scaledRubber: IAutoMovieRigMaterial = {
      id: "rubber-scaled",
      compliance: rubber.compliance! * (sL / sF),
      maximumCompression: rubber.maximumCompression! * sL,
    };
    const base = AutoMoviePhysicsPressing.press({ materials: [sand, rubber], force: 200, area: 0.01 });
    const scaled = AutoMoviePhysicsPressing.press({
      materials: [scaledSand, scaledRubber],
      force: 200 * sF,
      area: 0.01 * sL * sL,
    });
    assert.ok(base.success && scaled.success);
    near(scaled.value.depths, [base.value.depths[0] * sL, base.value.depths[1] * sL]);
    near(scaled.value.stays, [base.value.stays[0] * sL, base.value.stays[1] * sL]);
  });
});
