import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { IAutoMovieVector3, IAutoMovieWind } from "@automovie/interface";

import { AutoMoviePhysicsWind } from "../../physics/dynamics/AutoMoviePhysicsWind";
import type { IWindSpectrum } from "./IWindSpectrum";
import { prepareWindField } from "./prepareWindField";
import { windSpectrum } from "./windSpectrum";

describe("prepareWindField", () => {
  it("allocates no mode buffers for still air, steady flow or zero intensity", () => {
    const Original = Float64Array;
    let buffers = 0;
    try {
      globalThis.Float64Array = new Proxy(Original, {
        construct(target, args) {
          ++buffers;
          return Reflect.construct(target, args);
        },
      });
      for (const wind of [{ mean: ZERO, gusts: GUSTS }, { mean: MEAN },
        { mean: MEAN, gusts: { ...GUSTS, intensity: 0 } }]) {
        const field = prepareWindField(wind);
        assert.deepEqual(field.at(POINT, -0), field.at(POINT, 0));
        assert.equal(buffers, 0);
      }
      prepareWindField({ mean: MEAN, gusts: GUSTS });
      assert.ok(buffers > 0);
    } finally {
      globalThis.Float64Array = Original;
    }
  });

  it.each([8, 16])("shares one gust table across %i spatial readings", (count) => {
    const field = prepareWindField({ mean: MEAN, shear: SHEAR, gusts: GUSTS });
    const spectrum = field[windSpectrum];
    assert.ok(spectrum);
    const tables = new Set<ArrayLike<number>>();
    for (let i: number = 0; i < count; ++i) {
      const sample: IWindSpectrum = spectrum({ ...POINT, x: i, y: 2 * i * i });
      assert.equal(sample.mean.x, MEAN.x * i);
      assert.ok(sample.harmonics.length > 0);
      tables.add(sample.harmonics);
    }
    assert.equal(tables.size, 1);
  });

  it.each([8, 16])("writes one phase per mode for %i points at each new time", (count) => {
    const wind = { mean: MEAN, shear: SHEAR, gusts: GUSTS };
    const Original = Float64Array;
    let writes = 0;
    const field = (() => {
      try {
        globalThis.Float64Array = new Proxy(Original, {
          construct(target, args) {
            const values: Float64Array = Reflect.construct(target, args);
            return new Proxy(values, {
              get: (array, key) => Reflect.get(array, key, array),
              set(array, key, value) {
                ++writes;
                return Reflect.set(array, key, value);
              },
            });
          },
        });
        return prepareWindField(wind);
      } finally {
        globalThis.Float64Array = Original;
      }
    })();
    const spectrum = field[windSpectrum];
    assert.ok(spectrum);
    const modes = spectrum(POINT).harmonics.length / 4;
    assert.ok(modes > 0);
    for (const t of [0, 1.25, 0]) {
      const fresh = prepareWindField(wind);
      writes = 0;
      for (let i = 0; i < count; ++i) {
        const point = { ...POINT, x: i };
        assert.deepEqual(field.at(point, t), fresh.at(point, t));
      }
      assert.equal(writes, modes);
    }
    // No gust is summed where shear leaves no wind, or the new second would write its phases.
    writes = 0;
    assert.deepEqual(field.at({ ...POINT, y: 0 }, 7), ZERO);
    assert.equal(writes, 0);
  });

  it("does not borrow another second's phases through a nested point read", () => {
    const stated = { mean: MEAN, shear: SHEAR, gusts: GUSTS };
    const field = prepare(stated);
    const point = {
      ...POINT,
      get x(): number {
        field.at(POINT, 9);
        return POINT.x;
      },
    };
    for (const t of [0, 3, 3, 0]) {
      const expected = prepare(stated).at(POINT, t);
      assert.deepEqual(field.at(point, t), expected);
      assert.deepEqual(field.at(POINT, t), expected);
    }
  });

  it("owns a steady mean and returns fresh velocities in any read order", () => {
    const mean = { x: 3, y: 0, z: -4 };
    const field = prepare({ mean, gusts: { ...GUSTS, intensity: 0 } });
    mean.x = 0;
    field.at(POINT, 3).z = 0;

    assert.equal(field.peak, 5);
    assert.deepEqual(field.at({ x: 0, y: 8, z: 2 }, 10), MEAN);
    assert.deepEqual(field.at(POINT, 0), MEAN);
  });

  it("advects seeded gusts at the mean velocity and bounds their speed", () => {
    const north = prepare({ mean: MEAN, gusts: GUSTS });
    const same = prepare({ mean: MEAN, gusts: { ...GUSTS } });
    const south = prepare({ mean: MEAN, gusts: { ...GUSTS, seed: "south" } });
    const initial = north.at(POINT, 0);

    assert.ok(distance(north.at({ x: 15, y: 2, z: -8 }, 1), initial) < 1e-12);
    assert.deepEqual(same.at(POINT, 0), initial);
    assert.ok(distance(south.at(POINT, 0), initial) > 1e-12);
    assert.ok(distance(north.at(POINT, 1), initial) > 1e-12);
    assert.ok(Math.hypot(initial.x, initial.y, initial.z) <= north.peak);
  });

  it("applies square-root shear and keeps calm and uniform fields bounded", () => {
    const sheared = prepare({ mean: MEAN, shear: SHEAR });
    const calm = prepare({ mean: ZERO, shear: SHEAR, gusts: GUSTS });
    const uniform = prepare({ mean: MEAN, shear: { ...SHEAR, exponent: 0 } });

    assert.equal(sheared.peak, Infinity);
    assert.deepEqual(sheared.at(POINT, 0), MEAN);
    assert.deepEqual(sheared.at({ ...POINT, y: 8 }, 2), { x: 6, y: 0, z: -8 });
    for (const y of [0, -2])
      assert.equal(distance(sheared.at({ ...POINT, y }, 1), ZERO), 0);
    assert.equal(calm.peak, 0);
    assert.deepEqual(calm.at(POINT, 0), ZERO);
    assert.equal(uniform.peak, 5);
    assert.deepEqual(uniform.at({ ...POINT, y: 0 }, 0), MEAN);
  });

  it("tells the gusts, shear or density that mean nothing and blows without them", () => {
    const cases: [Partial<IAutoMovieWind>, string][] = [
      [{ gusts: { ...GUSTS, intensity: -1 } }, "gusts.intensity"],
      [{ gusts: { ...GUSTS, length: 0 } }, "gusts.length"],
      [{ shear: { ...SHEAR, height: 0 } }, "shear.height"],
      [{ shear: { ...SHEAR, exponent: -1 } }, "shear.exponent"],
      [{ density: 0 }, "density"],
    ];
    for (const [params, axis] of cases) {
      const result = AutoMoviePhysicsWind.prepare({ mean: MEAN, ...params });
      assert.ok(!result.success);
      assert.deepEqual(result.errors.map((error) => [error.cause, error.axis]), [["wind", axis]]);
      assert.deepEqual(result.value.at({ ...POINT, y: 8 }, 2), MEAN);
      assert.equal(result.value.peak, 5);
      assert.equal(result.value.density, undefined);
    }
    // What is stated well beside it still blows.
    const sheared = AutoMoviePhysicsWind.prepare({ mean: MEAN, shear: SHEAR, gusts: { ...GUSTS, length: -1 } });
    assert.deepEqual(sheared.value.at({ ...POINT, y: 8 }, 2), { x: 6, y: 0, z: -8 });
  });

  it("draws zero waves for still wind or zero intensity and never re-reads seed during evaluation", () => {
    let seedReads: number = 0;
    const makeGusts = (intensity: number): IAutoMovieWind.IGusts => ({
      get seed(): string {
        ++seedReads;
        return "tracked";
      },
      intensity,
      length: 5,
    });
    // Still wind or zero intensity: zero seed reads and zero waves.
    const stillField = prepareWindField({ mean: ZERO, gusts: makeGusts(0.5) });
    assert.equal(seedReads, 0, "still wind must not draw gust waves");
    const stillSpectrum = stillField[windSpectrum];
    assert.ok(stillSpectrum);
    assert.deepEqual(stillSpectrum(POINT).harmonics, []);
    assert.deepEqual(stillField.at(POINT, 1), ZERO);
    const zeroIntField = prepareWindField({ mean: MEAN, gusts: makeGusts(0) });
    assert.equal(seedReads, 0, "zero-intensity gusts must not draw gust waves");
    const zeroIntSpectrum = zeroIntField[windSpectrum];
    assert.ok(zeroIntSpectrum);
    assert.deepEqual(zeroIntSpectrum(POINT).harmonics, []);
    assert.deepEqual(zeroIntField.at(POINT, 1), MEAN);

    // Active gusts: reads seed only during preparation, never during repeated at() calls.
    const activeField = prepareWindField({ mean: MEAN, gusts: makeGusts(0.25) });
    const afterPrepare: number = seedReads;
    assert.ok(afterPrepare >= 1);
    const activeSpectrum = activeField[windSpectrum];
    assert.ok(activeSpectrum);
    assert.ok(activeSpectrum(POINT).harmonics.length > 0);
    for (let t: number = 0; t < 10; ++t) activeField.at(POINT, t);
    assert.equal(seedReads, afterPrepare, "no further seed draws during wind reads");
  });

  it("matches direct sampling in any point/time order when caching per-second gust phases", () => {
    const fieldA = prepare({ mean: MEAN, shear: SHEAR, gusts: GUSTS });
    const fieldB = prepare({ mean: MEAN, shear: SHEAR, gusts: GUSTS });
    const points: IAutoMovieVector3[] = Array.from({ length: 16 }, (_, i) => ({
      x: i * 1.3 - 4,
      y: 0.5 + (i % 5) * 0.8,
      z: -i * 0.7 + 2,
    }));
    const times: readonly number[] = [0, 1.25, 3.5];
    for (const t of times) {
      for (const p of points) {
        // fieldA samples all points at the same t (cache hit), fieldB alternates t (cache miss).
        fieldB.at(POINT, t + 100);
        const a = fieldA.at(p, t);
        const b = fieldB.at(p, t);
        assert.ok(distance(a, b) <= 1e-14, `wind mismatch at t=${t}: ${distance(a, b)}`);
      }
    }
  });
});

const MEAN: IAutoMovieVector3 = { x: 3, y: 0, z: -4 };
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const POINT: IAutoMovieVector3 = { x: 12, y: 2, z: -4 };
const GUSTS: IAutoMovieWind.IGusts = { seed: "north", intensity: 0.25, length: 5 };
const SHEAR: IAutoMovieWind.IShear = { height: 2, exponent: 0.5 };

function prepare(wind: IAutoMovieWind): AutoMoviePhysicsWind.IField {
  const result = AutoMoviePhysicsWind.prepare(wind);
  assert.ok(result.success);
  return result.value;
}

function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}
