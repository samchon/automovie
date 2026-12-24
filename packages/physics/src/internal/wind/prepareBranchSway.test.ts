import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { IAutoMovieVector3, IAutoMovieWind } from "@automovie/interface";

import type { AutoMoviePhysicsWind } from "../../physics/dynamics/AutoMoviePhysicsWind";
import { AIR_DENSITY } from "../physical-air/AIR_DENSITY";
import { prepareBranchSway } from "./prepareBranchSway";
import { prepareWindField } from "./prepareWindField";

describe("prepareBranchSway", () => {
  it("bends a cylindrical branch under a uniform crosswind", () => {
    const response = sway(BRANCH, wind({ mean: CROSSWIND }))(5);
    const load = 0.5 * AIR_DENSITY * 8 ** 2 * 0.4;
    const slope = (load * 2 ** 3) / (6 * RIGIDITY);
    const sag = (load * 2 ** 4) / (8 * RIGIDITY);
    const stretch = Math.hypot(1, slope);

    assert.deepEqual(response.axis, { x: 0, y: 0, z: -1 });
    assert.ok(Math.abs(response.tip.x - sag / stretch) < 1e-12);
    assert.ok(Math.abs(response.tip.y + (sag * (1 - 1 / stretch)) / slope) < 1e-12);
    assert.equal(response.tip.z, 0);
    assert.equal(response.angle(0), 0);
    assert.ok(Math.abs(response.angle(0.5) - degrees((slope * 7) / 8)) < 1e-12);
    assert.ok(Math.abs(response.angle(1) - degrees(slope)) < 1e-12);
  });

  it("bends by the density of what flows and by its own drag", () => {
    const turn = (drag: number, density?: number): number =>
      Math.tan((sway({ ...BRANCH, drag }, wind({ mean: CROSSWIND, ...(density === undefined ? {} : { density }) }))(1).angle(1) * Math.PI) / 180);
    const plain = turn(1);
    assert.ok(Math.abs(turn(1.2) - 1.2 * plain) < 1e-12);
    // A current of water at the speed that gives the same pressure.
    const slow = Math.sqrt(AIR_DENSITY / 1025);
    const current = sway(BRANCH, wind({ mean: { x: slow * CROSSWIND.x, y: 0, z: slow * CROSSWIND.z }, density: 1025 }))(1);
    assert.ok(Math.abs(Math.tan((current.angle(1) * Math.PI) / 180) - plain) < 1e-12);
  });

  it("reads no transverse load under axial flow and reads shear at the midpoint", () => {
    const parallel = sway(BRANCH, wind({ mean: { x: 0, y: 8, z: 0 } }))(1);
    assert.deepEqual(parallel.tip, { x: 0, y: 0, z: 0 });
    assert.equal(parallel.angle(1), 0);

    const base = { ...BRANCH.base, y: 0 };
    const shear = wind({ mean: CROSSWIND, shear: { height: 1, exponent: 0.2 } });
    const bent = sway({ ...BRANCH, base }, shear)(5);
    const reference = sway(BRANCH, wind({ mean: CROSSWIND }))(5);
    assert.deepEqual(bent.tip, reference.tip);
  });

  it("reads a custom field once at the tapered branch midpoint and query time", () => {
    const calls: [IAutoMovieVector3, number][] = [];
    const read = sway(
      { ...BRANCH, tip: 0.05 },
      {
        peak: 8,
        at: (point, time) => {
          calls.push([{ ...point }, time]);
          return CROSSWIND;
        },
      },
    );
    assert.deepEqual(calls, []);
    const bend = read(2);
    const load = 0.5 * AIR_DENSITY * 8 ** 2 * 0.35;
    const slope = (load * 2 ** 3) / (3 * RIGIDITY);
    // The compliance integral of u³/(1-u/2) from zero to one.
    const sag = (load * 2 ** 4 * (16 * Math.LN2 - 32 / 3)) / (2 * RIGIDITY);

    assert.deepEqual(calls, [[{ x: 3, y: 2, z: 2 }, 2]]);
    assert.ok(Math.abs(bend.tip.x - sag / Math.hypot(1, slope)) < 1e-12);
    assert.ok(Math.abs(bend.angle(1) - degrees(slope)) < 1e-12);
  });

  it("keeps the prepared gust phase during out-of-order branch reads", () => {
    const gusts = { intensity: 0.12, length: 4, seed: "breeze" };
    const first = sway(BRANCH, wind({ mean: CROSSWIND, gusts }));
    const same = sway(BRANCH, wind({ mean: CROSSWIND, gusts: { ...gusts } }));
    const other = sway(
      BRANCH,
      wind({ mean: CROSSWIND, gusts: { ...gusts, seed: "wind" } }),
    );
    const initial = first(2).tip;
    assert.ok(Math.abs(first(9).tip.x - initial.x) > 1e-8);
    assert.ok(Math.abs(other(2).tip.x - initial.x) > 1e-8);
    assert.deepEqual(same(2).tip, initial);
    assert.deepEqual(first(2).tip, initial);
  });

  it("bounds the tip's turn at every second by its greatest load", () => {
    const steady = sway(BRANCH, wind({ mean: CROSSWIND }));
    assert.ok(Math.abs(steady.peak - steady(0).angle(1)) < 1e-12);
    assert.equal(sway(BRANCH, wind({ mean: { x: 0, y: 8, z: 0 } })).peak, 0);

    const gusts = { intensity: 0.3, length: 4, seed: "breeze" };
    const gusty = sway(BRANCH, wind({ mean: CROSSWIND, gusts }));
    let greatest: number = 0;
    for (let t: number = 0; t < 600; t += 0.05)
      greatest = Math.max(greatest, Math.abs(gusty(t).angle(1)));
    assert.ok(greatest > steady.peak && greatest <= gusty.peak);

    // A field that only promises its speed may blow across at all of it.
    const custom = sway(BRANCH, { at: () => CROSSWIND, peak: 8 });
    assert.ok(Math.abs(custom.peak - custom(0).angle(1)) < 1e-12);
    assert.equal(sway(BRANCH, { at: () => CROSSWIND, peak: Infinity }).peak, 90);
  });

  it("refuses zero tip radius and critical damping during preparation", () => {
    const still = wind({ mean: { x: 0, y: 0, z: 0 } });
    for (const [branch, axis] of [
      [{ ...BRANCH, tip: 0 }, "branch.tip"],
      [{ ...BRANCH, damping: 1 }, "branch.damping"],
    ] as const) {
      const result = prepareBranchSway(branch, still);
      assert.ok(!result.success);
      assert.equal(result.type, "branch");
      assert.equal(result.axis, axis);
    }
  });
});

const BRANCH: AutoMoviePhysicsWind.IBranch = {
  base: { x: 3, y: 1, z: 2 },
  direction: { x: 0, y: 1, z: 0 },
  length: 2,
  radius: 0.1,
  tip: 0.1,
  stiffness: 1e7,
  density: 600,
  leaves: 0.4,
  damping: 0.2,
};
const CROSSWIND: IAutoMovieVector3 = { x: 8, y: 0, z: 0 };
const RIGIDITY: number = (BRANCH.stiffness * Math.PI * 0.1 ** 4) / 4;

function wind(props: IAutoMovieWind): AutoMoviePhysicsWind.IField {
  const result = prepareWindField(props);
  assert.ok(result.success);
  return result.value;
}

function sway(
  branch: AutoMoviePhysicsWind.IBranch,
  field: AutoMoviePhysicsWind.IField,
): AutoMoviePhysicsWind.ISway {
  const result = prepareBranchSway(branch, field);
  assert.ok(result.success);
  return result.value;
}

function degrees(slope: number): number {
  return (Math.atan(slope) * 180) / Math.PI;
}
