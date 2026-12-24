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
});
