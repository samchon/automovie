import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { IAutoMovieVector3, IAutoMovieWind } from "@automovie/interface";

import { AutoMoviePhysicsWind } from "../../physics/dynamics/AutoMoviePhysicsWind";

describe("preparePlateSway", () => {
  it("reports the steady approximation for a custom field and samples it once", () => {
    let samples: number = 0;
    const answer = AutoMoviePhysicsWind.plates(BEAM, {
      peak: 5,
      at: (point, t) => {
        ++samples;
        assert.deepEqual(point, { x: 0, y: 0, z: 0 });
        assert.equal(t, 0);
        return { x: 3, y: 0, z: -4 };
      },
    });
    assert.ok(answer.success);
    assert.deepEqual(answer.warnings?.map((finding) => finding.axis), ["beam.drag", "field.at"]);
    assert.equal(answer.value.peak(-3), answer.value.peak(30));
    assert.equal(samples, 1);
  });

  it("turns a plate anywhere by the tip's turn sway gives its beam there", () => {
    const plates = prepare(GUSTY);
    const field = AutoMoviePhysicsWind.prepare(GUSTY);
    assert.ok(field.success);
    for (const [base, direction] of PLACES)
      for (const t of [0, 0.37, 2, 11.5]) {
        const sway = AutoMoviePhysicsWind.sway({ ...BEAM, base, direction }, field.value);
        assert.ok(sway.success);
        const expected: number = sway.value(t).angle(1);
        assert.ok(
          Math.abs(turn(plates, base, direction, t) - expected) < 1e-9,
          `${turn(plates, base, direction, t)} is not ${expected}`,
        );
      }
  });

  it("bounds every turn below a height and turns nothing in still air", () => {
    const plates = prepare(GUSTY);
    let greatest: number = 0;
    for (let t: number = 0; t < 120; t += 0.05)
      for (const [base, direction] of PLACES)
        greatest = Math.max(greatest, Math.abs(turn(plates, base, direction, t)));
    assert.ok(greatest > 0 && greatest <= plates.peak(3));
    assert.ok(plates.peak(3) < plates.peak(6));

    const still = prepare({ mean: { x: 0, y: 0, z: 0 }, gusts: GUSTY.gusts! });
    assert.deepEqual(still.harmonics, []);
    assert.equal(still.peak(10), 0);
    assert.equal(turn(still, PLACES[0]![0], PLACES[0]![1], 3), 0);
    const steady = prepare({ mean: GUSTY.mean });
    assert.deepEqual(steady.harmonics, []);
    assert.equal(steady.shear, null);
    assert.equal(steady.peak(-5), steady.peak(50));
  });

  it("tells what prepare and sway tell and turns the plates as the rest allows", () => {
    const wind = AutoMoviePhysicsWind.plates(BEAM, { ...GUSTY, gusts: { ...GUSTY.gusts!, length: 0 } });
    assert.ok(!wind.success);
    assert.deepEqual(wind.errors.map(({ axis }) => axis), ["gusts.length"]);
    // What is assumed stands beside what is wrong.
    assert.deepEqual(wind.warnings?.map(({ axis }) => axis), ["beam.drag"]);
    assert.deepEqual(wind.value.harmonics, []);
    assert.equal(wind.value.peak(3), prepare({ mean: GUSTY.mean, shear: GUSTY.shear! }).peak(3));
    const beam = AutoMoviePhysicsWind.plates({ ...BEAM, stiffness: 0 }, GUSTY);
    assert.ok(!beam.success);
    assert.deepEqual(beam.errors.map(({ axis }) => axis), ["beam.stiffness"]);
    assert.equal(beam.value.slope, 0);
    assert.equal(beam.value.peak(Infinity), 0);
  });

  it.each([8, 16])("isolates edited plate outputs across %i peak and restored beam reads", (count) => {
    const field = AutoMoviePhysicsWind.prepare(GUSTY);
    assert.ok(field.success);
    const first = AutoMoviePhysicsWind.plates(BEAM, field.value);
    assert.ok(first.success && first.value.shear);
    const bound: number = first.value.peak(4);
    first.value.mean.x = 100;
    first.value.shear.height = 40;
    first.value.harmonics[0]!.gain = 100;
    const baseline = prepare(GUSTY);
    for (let i: number = 0; i < count; ++i) {
      const beam = { ...BEAM, damping: i % 2 === 0 ? 0.1 : BEAM.damping };
      const shared = AutoMoviePhysicsWind.plates(beam, field.value);
      const fresh = AutoMoviePhysicsWind.plates(beam, GUSTY);
      assert.ok(shared.success && fresh.success);
      assert.deepEqual(shared.value.mean, baseline.mean);
      assert.deepEqual(shared.value.shear, baseline.shear);
      assert.deepEqual(shared.value.harmonics, fresh.value.harmonics);
      assert.equal(shared.value.peak(i), fresh.value.peak(i));
      assert.equal(first.value.peak(4), bound);
      assert.equal(shared.value.peak(4), i % 2 ? bound : fresh.value.peak(4));
    }
  });

  it("shares one prepared wind field across multiple beams without redrawing gusts", () => {
    let seedReads: number = 0;
    const trackedWind: IAutoMovieWind = {
      mean: GUSTY.mean,
      shear: GUSTY.shear!,
      gusts: {
        intensity: GUSTY.gusts!.intensity,
        length: GUSTY.gusts!.length,
        get seed(): string {
          ++seedReads;
          return GUSTY.gusts!.seed;
        },
      },
    };
    const field = AutoMoviePhysicsWind.prepare(trackedWind);
    assert.ok(field.success);
    const afterPrepare: number = seedReads;
    assert.equal(afterPrepare, 1);

    for (const scale of [0.8, 1.0, 1.25, 1.5, 2.0]) {
      const scaledBeam: AutoMoviePhysicsWind.IBeam = {
        ...BEAM,
        length: BEAM.length * scale,
        area: BEAM.area * scale,
      };
      const shared = AutoMoviePhysicsWind.plates(scaledBeam, field.value);
      const raw = AutoMoviePhysicsWind.plates(scaledBeam, GUSTY);
      assert.ok(shared.success && raw.success);
      assert.deepEqual(shared.value.harmonics, raw.value.harmonics);
      assert.equal(shared.value.slope, raw.value.slope);
      assert.equal(shared.value.peak(4), raw.value.peak(4));
    }
    assert.equal(seedReads, afterPrepare, "reusing a prepared wind field must draw gusts once");
  });
});

/** Four centimetres of beam that bear a plate of 30 cm². */
const BEAM: AutoMoviePhysicsWind.IBeam = {
  length: 0.04,
  radius: 0.0012,
  tip: 0.0008,
  stiffness: 2e8,
  density: 900,
  area: 0.003,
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

function prepare(wind: IAutoMovieWind): AutoMoviePhysicsWind.IPlates {
  const result = AutoMoviePhysicsWind.plates(BEAM, wind);
  assert.ok(result.success);
  return result.value;
}

/** The turn the documented formula gives, degrees. */
function turn(
  { mean, direction, shear, slope, harmonics }: AutoMoviePhysicsWind.IPlates,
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
