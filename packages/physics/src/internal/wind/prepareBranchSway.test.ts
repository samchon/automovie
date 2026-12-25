import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { IAutoMovieVector3, IAutoMovieWind } from "@automovie/interface";

import { AutoMoviePhysicsWind } from "../../physics/dynamics/AutoMoviePhysicsWind";
import { AIR_DENSITY } from "../physical-air/AIR_DENSITY";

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

  it("tells each number without a meaning and sways as the rest allows", () => {
    const steady = wind({ mean: CROSSWIND });
    const plain = sway(BRANCH, steady)(1).angle(1);
    const upright = { ...BRANCH, direction: { x: 0, y: 0, z: 0 } };
    for (const [branch, axis, turn] of [
      [{ ...BRANCH, tip: 0 }, "branch.tip", 0],
      [{ ...BRANCH, length: -2 }, "branch.length", 0],
      [{ ...BRANCH, stiffness: 0 }, "branch.stiffness", 0],
      [{ ...BRANCH, density: 0 }, "branch.density", plain],
      [{ ...BRANCH, damping: 0 }, "branch.damping", plain],
      [{ ...BRANCH, drag: -1 }, "branch.drag", plain],
      [upright, "branch.direction", plain],
    ] as const) {
      const result = AutoMoviePhysicsWind.sway(branch, steady);
      assert.ok(!result.success);
      assert.deepEqual(result.errors.map((error) => [error.cause, error.axis]), [["branch", axis]]);
      assert.equal(result.value(1).angle(1), turn);
      assert.equal(result.value.peak, turn);
    }
  });

  it("follows each gust at once without a mass and damps it more beyond the critical ratio", () => {
    const gusts = { intensity: 0.3, length: 4, seed: "breeze" };
    const gusty = wind({ mean: CROSSWIND, gusts });
    const light = AutoMoviePhysicsWind.sway({ ...BRANCH, density: 0 }, gusty).value;
    const steady = sway(BRANCH, wind({ mean: CROSSWIND }))(0).angle(1);
    const slope = (angle: number): number => Math.tan((angle * Math.PI) / 180);
    const middle = { x: 3, y: 2, z: 2 };
    for (const t of [0, 1.3, 7]) {
      const swell = gusty.at(middle, t).x / CROSSWIND.x - 1;
      // The load is linear in the gust about its mean.
      assert.ok(Math.abs(slope(light(t).angle(1)) - slope(steady) * (1 + 2 * swell)) < 1e-12);
    }
    assert.ok(sway({ ...BRANCH, damping: 2 }, gusty).peak < sway(BRANCH, gusty).peak);
  });

  it("refuses non-finite or out-of-range length ratios on angle()", () => {
    const active = sway(BRANCH, wind({ mean: CROSSWIND }))(1);
    const calm = sway(BRANCH, wind({ mean: { x: 0, y: 0, z: 0 } }))(1);
    for (const bend of [active, calm]) {
      for (const bad of [-0.01, 1.01, Number.NaN, Number.POSITIVE_INFINITY])
        assert.throws(() => bend.angle(bad), RangeError);
    }
  });

  it("rescales prepare, sway, and leaves consistently across length, time, and mass units", () => {
    const sL: number = 2.5;
    const sT: number = 1.6;
    const sM: number = 3.2;
    const sV: number = sL / sT;
    const sRho: number = sM / (sL ** 3);
    const sE: number = sM / (sL * sT * sT);

    const baseWind: IAutoMovieWind = {
      mean: CROSSWIND,
      density: AIR_DENSITY,
      shear: { height: 2, exponent: 0.2 },
      gusts: { intensity: 0.2, length: 4, seed: "scale" },
    };
    const scaledWind: IAutoMovieWind = {
      mean: { x: CROSSWIND.x * sV, y: CROSSWIND.y * sV, z: CROSSWIND.z * sV },
      density: AIR_DENSITY * sRho,
      shear: { height: 2 * sL, exponent: 0.2 },
      gusts: { intensity: 0.2, length: 4 * sL, seed: "scale" },
    };
    const scaledBranch: AutoMoviePhysicsWind.IBranch = {
      base: { x: BRANCH.base.x * sL, y: BRANCH.base.y * sL, z: BRANCH.base.z * sL },
      direction: BRANCH.direction,
      length: BRANCH.length * sL,
      radius: BRANCH.radius * sL,
      tip: BRANCH.tip * sL,
      stiffness: BRANCH.stiffness * sE,
      density: BRANCH.density * sRho,
      leaves: BRANCH.leaves * sL * sL,
      damping: BRANCH.damping,
    };

    const f0 = wind(baseWind);
    const f1 = wind(scaledWind);
    const v0 = f0.at({ x: 3, y: 2, z: 2 }, 1.5);
    const v1 = f1.at({ x: 3 * sL, y: 2 * sL, z: 2 * sL }, 1.5 * sT);
    assert.ok(Math.abs(v1.x - v0.x * sV) < 1e-11);
    assert.ok(Math.abs(v1.y - v0.y * sV) < 1e-11);
    assert.ok(Math.abs(v1.z - v0.z * sV) < 1e-11);

    const sw0 = sway(BRANCH, f0);
    const sw1 = sway(scaledBranch, f1);
    assert.ok(Math.abs(sw1.peak - sw0.peak) < 1e-10);
    const b0 = sw0(1.5);
    const b1 = sw1(1.5 * sT);
    assert.ok(Math.abs(b1.angle(0.5) - b0.angle(0.5)) < 1e-10);
    assert.ok(Math.abs(b1.angle(1) - b0.angle(1)) < 1e-10);
    assert.ok(Math.abs(b1.tip.x - b0.tip.x * sL) < 1e-10);
    assert.ok(Math.abs(b1.tip.y - b0.tip.y * sL) < 1e-10);

    const l0 = AutoMoviePhysicsWind.leaves(BRANCH, baseWind);
    const l1 = AutoMoviePhysicsWind.leaves(scaledBranch, scaledWind);
    assert.ok(l0.success && l1.success);
    assert.ok(Math.abs(l1.value.slope / l0.value.slope - (sT * sT) / (sL * sL)) < 1e-10);
    assert.ok(Math.abs(l1.value.peak(5 * sL) - l0.value.peak(5)) < 1e-10);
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
  const result = AutoMoviePhysicsWind.prepare(props);
  assert.ok(result.success);
  return result.value;
}

function sway(
  branch: AutoMoviePhysicsWind.IBranch,
  field: AutoMoviePhysicsWind.IField,
): AutoMoviePhysicsWind.ISway {
  const result = AutoMoviePhysicsWind.sway(branch, field);
  assert.ok(result.success);
  return result.value;
}

function degrees(slope: number): number {
  return (Math.atan(slope) * 180) / Math.PI;
}
