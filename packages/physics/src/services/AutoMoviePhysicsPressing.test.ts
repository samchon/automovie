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
