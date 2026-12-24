import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { IAutoMovieVector3, IAutoMovieWind } from "@automovie/interface";

import { AutoMoviePhysicsWind } from "../../physics/dynamics/AutoMoviePhysicsWind";

describe("prepareLeafSway", () => {
  it("turns a leaf anywhere by the tip's turn sway gives its beam there", () => {
    const leaves = prepare(GUSTY);
    const field = AutoMoviePhysicsWind.prepare(GUSTY);
    assert.ok(field.success);
    for (const [base, direction] of PLACES)
      for (const t of [0, 0.37, 2, 11.5]) {
        const sway = AutoMoviePhysicsWind.sway({ ...BEAM, base, direction }, field.value);
        assert.ok(sway.success);
        const expected: number = sway.value(t).angle(1);
        assert.ok(
          Math.abs(turn(leaves, base, direction, t) - expected) < 1e-9,
          `${turn(leaves, base, direction, t)} is not ${expected}`,
        );
      }
  });

  it("bounds every turn below a height and turns nothing in still air", () => {
    const leaves = prepare(GUSTY);
    let greatest: number = 0;
    for (let t: number = 0; t < 120; t += 0.05)
      for (const [base, direction] of PLACES)
        greatest = Math.max(greatest, Math.abs(turn(leaves, base, direction, t)));
    assert.ok(greatest > 0 && greatest <= leaves.peak(3));
    assert.ok(leaves.peak(3) < leaves.peak(6));

    const still = prepare({ mean: { x: 0, y: 0, z: 0 }, gusts: GUSTY.gusts! });
    assert.deepEqual(still.harmonics, []);
    assert.equal(still.peak(10), 0);
    assert.equal(turn(still, PLACES[0]![0], PLACES[0]![1], 3), 0);
    const steady = prepare({ mean: GUSTY.mean });
    assert.deepEqual(steady.harmonics, []);
    assert.equal(steady.shear, null);
    assert.equal(steady.peak(-5), steady.peak(50));
  });

  it("tells what prepare and sway tell and turns the leaves as the rest allows", () => {
    const wind = AutoMoviePhysicsWind.leaves(BEAM, { ...GUSTY, gusts: { ...GUSTY.gusts!, length: 0 } });
    assert.ok(!wind.success);
    assert.deepEqual(wind.errors.map(({ axis }) => axis), ["gusts.length"]);
    assert.deepEqual(wind.value.harmonics, []);
    assert.equal(wind.value.peak(3), prepare({ mean: GUSTY.mean, shear: GUSTY.shear! }).peak(3));
    const beam = AutoMoviePhysicsWind.leaves({ ...BEAM, stiffness: 0 }, GUSTY);
    assert.ok(!beam.success);
    assert.deepEqual(beam.errors.map(({ axis }) => axis), ["branch.stiffness"]);
    assert.equal(beam.value.slope, 0);
    assert.equal(beam.value.peak(Infinity), 0);
  });
});

/** A leaf's stem and blade: 4 cm of stem bearing 30 cm² of blade. */
const BEAM: AutoMoviePhysicsWind.IBeam = {
  length: 0.04,
  radius: 0.0012,
  tip: 0.0008,
  stiffness: 2e8,
  density: 900,
  leaves: 0.003,
  damping: 0.3,
};

const GUSTY: IAutoMovieWind = {
  mean: { x: 4, y: 0, z: 3 },
  gusts: { intensity: 0.3, length: 3, seed: "crown" },
  shear: { height: 2, exponent: 0.2 },
};

const PLACES: readonly (readonly [IAutoMovieVector3, IAutoMovieVector3])[] = [
  [{ x: 0.3, y: 2.4, z: -1 }, { x: 0, y: 1, z: 0 }],
  [{ x: -4, y: 1.1, z: 2 }, { x: 0.6, y: 0, z: 0.8 }],
  [{ x: 7, y: 2.9, z: 0.5 }, { x: -0.48, y: 0.6, z: 0.64 }],
];

function prepare(wind: IAutoMovieWind): AutoMoviePhysicsWind.ILeaves {
  const result = AutoMoviePhysicsWind.leaves(BEAM, wind);
  assert.ok(result.success);
  return result.value;
}

/** The turn the documented formula gives, degrees. */
function turn(
  { mean, direction, shear, slope, harmonics }: AutoMoviePhysicsWind.ILeaves,
  base: IAutoMovieVector3,
  d: IAutoMovieVector3,
  t: number,
): number {
  const middle = add(base, d, BEAM.length / 2);
  const scale: number =
    shear === null ? 1 : (Math.max(0, middle.y) / shear.height) ** shear.exponent;
  const across = add(mean, d, -dot(d, mean));
  const load: number = dot(across, across) * scale * scale;
  let factor: number = 1;
  for (const { gain, wavenumber, rate, phase } of harmonics)
    factor += gain * Math.cos(phase + wavenumber * dot(direction, middle) - rate * t);
  return (Math.atan(slope * load * factor) * 180) / Math.PI;
}

function add(a: IAutoMovieVector3, b: IAutoMovieVector3, k: number): IAutoMovieVector3 {
  return { x: a.x + b.x * k, y: a.y + b.y * k, z: a.z + b.z * k };
}

function dot(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}
