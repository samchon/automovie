import { AutoMovieGeometryMath, AutoMovieGeometrySpectralField } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test, vi } from "vitest";
import type {
  IAutoMovieFluidWavesGerstner,
  IAutoMovieFluidWavesSea,
} from "@automovie/interface";

import { AutoMoviePhysicsFluidWaves } from "../../fluid/AutoMoviePhysicsFluidWaves";
import { createExactSteepness } from "./createExactSteepness";
import * as prepareFluidWavesModule from "./prepareFluidWaves";

/** Waves under standard gravity. */
const prepareFluidWaves = (waves: Parameters<typeof prepareFluidWavesModule.prepareFluidWaves>[0]): ReturnType<typeof prepareFluidWavesModule.prepareFluidWaves> => prepareFluidWavesModule.prepareFluidWaves(waves, 9.80665);

/** One wave with k = 1, bearing (0.6, 0.8), reach 0.5 and phase 30°. */
const WAVE: IAutoMovieFluidWavesGerstner.IWave = {
  direction: { x: 3, y: 20, z: 4 },
  amplitude: 0.75,
  length: 2 * Math.PI,
  steepness: 0.5,
  phase: 30,
};

function gerstner(waves: IAutoMovieFluidWavesGerstner.IWave[]): IAutoMovieFluidWavesGerstner {
  return { type: "gerstner", level: 2, waves };
}

function sea(partial: Partial<IAutoMovieFluidWavesSea> = {}): IAutoMovieFluidWavesSea {
  return { type: "sea", seed: "wind", shortest: 2, level: 0, wind: { x: 4, y: 0, z: 0 }, count: 64, choppiness: 0.5, ...partial };
}

function close(actual: number, expected: number, tolerance: number): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} vs ${expected}`);
}

test("certifies the measured force frame against a moving trochoid and refuses unresolved phases", () => {
  for (const steepness of [0, 0.5]) {
    const waves = gerstner([{ ...WAVE, direction: { x: 1, y: 0, z: 0 }, phase: 0, steepness }]);
    const measured = prepareFluidWavesModule.prepareFluidWaves(waves, 4, true);
    const ordinary = prepareFluidWavesModule.prepareFluidWaves(waves, 4);
    assert.ok(measured.success && ordinary.success);
    const { error, residual } = measured.value.spectrum();
    assert.ok(error > 0 && error <= 0.75e-13);
    assert.ok(residual <= 0.75e-13);
    assert.equal(residual === 0, steepness === 0);
    assert.ok(ordinary.value.spectrum().error > error);
    for (const t of [2, 0, 0.25, 2]) {
      const read = measured.value.frame(t);
      for (const phase of [0.5, 1.25, 2.5]) {
        // k = 1, omega = 2. The material point at phase + 2t has this phase at t.
        const sine: number = Math.sin(phase);
        const cosine: number = Math.cos(phase);
        const x: number = phase + 2 * t - steepness * sine;
        const sample = read(x, 0);
        close(sample.height, 2 + 0.75 * cosine, error);
        const dx: number = 1 - steepness * cosine;
        const dy: number = -0.75 * sine;
        const norm: number = Math.hypot(dx, dy);
        // The inverse stretches by at most two. Both tangent and velocity
        // change by at most two per radian, and the tangent length is >= 1/2.
        const allowance: number = 8 * (residual + error);
        close(sample.normal.x, -dy / norm, allowance);
        close(sample.normal.y, dx / norm, allowance);
        close(sample.velocity.x, 2 * steepness * cosine, allowance);
        close(sample.velocity.y, 1.5 * sine, allowance);
        assert.equal(sample.velocity.z, 0);
      }
    }
    assert.throws(() => measured.value.frame(0)(1e6, 0), RangeError);
    assert.ok(Math.abs(ordinary.value.frame(0)(1e6, 0).height - 2) <= 0.75);
  }
});

test("keeps the measured sea within the force budget across the submerged corners", () => {
  for (const choppiness of [1, 0.01]) {
    const waves = sea({ seed: "wind-warn", wind: { x: 0, y: 0, z: 12 }, shortest: 0.3, count: 16, choppiness });
    const measured = prepareFluidWavesModule.prepareFluidWaves(waves, 9.80665, true);
    const ordinary = prepareFluidWaves(waves);
    assert.ok(measured.success && ordinary.success);
    assert.deepEqual(measured.warnings, ordinary.warnings);
    const { error, residual, waves: modes } = measured.value.spectrum();
    assert.ok(error > 0 && error <= 1e-13 * measured.value.crest);
    assert.ok(residual > 0 && residual <= 1e-13 * measured.value.crest);
    const reference = ordinary.value.spectrum();
    assert.deepEqual(modes, reference.waves);
    // At the first interior turning probe the horizontal residual alone
    // used to pass, leaving too little precision for the height at (-.05,.05).
    for (const second of [2, 0, 0.19098300562505255, 0.25, 0.75, 1.5, 2]) {
      const frame = measured.value.frame(second);
      for (const x of [-0.05, 0, 0.05])
        for (const z of [-0.05, 0, 0.05]) {
          const sample = frame(x, z);
          assert.ok(sample.normal.y > 0);
          close(sample.height, ordinary.value.at(x, z, second).height, error + reference.error);
        }
    }
  }
});

test("moves the particle on its trochoid at the deep-water frequency", () => {
  const prepared = prepareFluidWaves(gerstner([WAVE]));
  assert.ok(prepared.success);
  assert.equal(prepared.value.crest, 0.75);
  // Rest origin: X = -0.5 (0.6, 0.8) sin 30°, y = 2 + 0.75 cos 30°.
  const start = prepared.value.particle(0, 0, 0);
  close(start.x, -0.15, 1e-15);
  close(start.y, 2 + 0.375 * Math.sqrt(3), 1e-15);
  close(start.z, -0.2, 1e-15);
  // ω = sqrt(g k) carries phase 30° to the crest at t = (π/6) / ω.
  const crest = prepared.value.particle(0, 0, Math.PI / 6 / Math.sqrt(9.80665));
  close(crest.x, 0, 1e-15);
  close(crest.y, 2.75, 1e-15);
  close(crest.z, 0, 1e-15);
});

test("runs waves by the gravity that is given, and has none where nothing weighs", () => {
  for (const waves of [gerstner([WAVE]), gerstner([{ ...WAVE, length: 20 }])]) {
    const [earth, heavy] = [2, 8].map((gravity) => {
      const prepared = prepareFluidWavesModule.prepareFluidWaves(waves, gravity);
      assert.ok(prepared.success);
      return prepared.value;
    });
    // At four times the weight the same fluid comes in half the time.
    for (const t of [0, 0.3, 1.7]) {
      const [slow, fast] = [earth.particle(1, 2, t), heavy.particle(1, 2, t / 2)];
      for (const axis of ["x", "y", "z"] as const) close(fast[axis], slow[axis], 1e-12);
    }
    const adrift = prepareFluidWavesModule.prepareFluidWaves(waves, 0);
    assert.ok(!adrift.success);
    assert.equal(adrift.axis, "gravity");
  }
});

test("refuses the first inadmissible authored wave", () => {
  const cases: [IAutoMovieFluidWavesGerstner.IWave[], string, string, number, string][] = [
    [[], "waves", "waves", 0, "Give at least one authored wave."],
    [[{ ...WAVE, amplitude: 0 }], "waves", "waves[0].amplitude", 0, "Give a positive amplitude in metres."],
    [
      [{ ...WAVE, length: 0 }],
      "waves",
      "waves[0].length",
      0,
      "Give a positive wavelength with a finite positive wavenumber.",
    ],
    [[{ ...WAVE, direction: { x: 0, y: 5, z: 0 } }], "waves", "waves[0].direction", 0, "Give a nonzero horizontal direction."],
    [
      [{ ...WAVE, steepness: -0.1 }],
      "steepness",
      "waves[0].steepness",
      -0.1,
      "Use nonnegative steepnesses whose sum is below one.",
    ],
    [
      [WAVE, WAVE],
      "steepness",
      "waves[1].steepness",
      0.5,
      "Use nonnegative steepnesses whose sum is below one.",
    ],
    // a ω = 1e308 · sqrt(9.80665) overflows the rise-rate bound.
    [
      [{ ...WAVE, amplitude: 1e308 }],
      "waves",
      "waves[0]",
      0,
      "Reduce the combined bound on height, displacement, slope or velocity.",
    ],
    // k = 4 rounds the reach 5e-324 / 4 to zero.
    [
      [{ ...WAVE, direction: { x: 1, y: 0, z: 0 }, length: Math.PI / 2, steepness: 5e-324 }],
      "waves",
      "waves[0]",
      0,
      "Use zero steepness or give the wave a representable horizontal displacement.",
    ],
  ];
  for (const [waves, type, axis, value, fix] of cases)
    assert.deepEqual(prepareFluidWaves(gerstner(waves)), {
      success: false,
      type,
      axis,
      value,
      feasible: null,
      fix,
    });
});

test("refuses a wind sea without wind, band, count or choppiness", () => {
  assert.deepEqual(prepareFluidWaves(sea({ wind: { x: 0, y: 3, z: 0 } })), {
    success: false,
    type: "spectrum",
    axis: "wind",
    value: 0,
    feasible: null,
    fix: "Give a nonzero horizontal wind in metres per second.",
  });
  assert.deepEqual(prepareFluidWaves(sea({ shortest: 0 })), {
    success: false,
    type: "spectrum",
    axis: "shortest",
    value: 0,
    feasible: null,
    fix: "Give a positive wavelength in metres.",
  });
  assert.deepEqual(prepareFluidWaves(sea({ count: 1.5 })), {
    success: false,
    type: "spectrum",
    axis: "count",
    value: 1.5,
    feasible: { type: "range", minimum: 1, maximum: 0xffffffff, unit: "waves" },
    fix: "Give a positive integer wave count.",
  });
  assert.deepEqual(prepareFluidWaves(sea({ choppiness: 2 })), {
    success: false,
    type: "steepness",
    axis: "choppiness",
    value: 2,
    feasible: { type: "range", minimum: 0, maximum: 1, unit: "ratio" },
    fix: "Give a choppiness from zero to one.",
  });
  // At 4 m/s the band starts at (g / 16) / sqrt(746) ≈ 0.0224 rad/m,
  // above 2π / 1000.
  assert.deepEqual(prepareFluidWaves(sea({ shortest: 1000 })), {
    success: false,
    type: "spectrum",
    axis: "shortest",
    value: 1000,
    feasible: null,
    fix: "Give a representable band containing wind-wave energy.",
  });
});

test.each([8, 16])("a wind sea draws %i spatial modes without discarded dispersion", (count): void => {
  const roots = vi.spyOn(Math, "sqrt");
  const limits = vi.spyOn(Math, "min");
  try {
    const result = prepareFluidWaves(sea({ count }));
    assert.ok(result.success);
    const actual = roots.mock.calls.length;
    const g = 9.80665;
    const gravityRoots = roots.mock.calls.filter(([value]) => value === g).length;
    const caps = limits.mock.calls.filter(([value, maximum]) => value === 0.5 && maximum > 0.5).length;
    const scale = g / 16;
    const numbers = new Set<number>();
    const modes = AutoMovieGeometrySpectralField.draw({
      lowest: scale / Math.sqrt(746), highest: Math.PI, count, seed: "wind",
      direction: { x: 1, y: 0, z: 0 }, spread: 90,
      density: (k) => {
        const ratio = scale / k;
        return 0.00405 * AutoMovieGeometryMath.exp(-(ratio * ratio)) / k / k / k;
      },
      dispersion: (k) => {
        numbers.add(k);
        return Math.sqrt(g) * Math.sqrt(k);
      },
    });
    assert.equal(numbers.size, count);
    const dispersions = (from: number, to: number): number =>
      roots.mock.calls.slice(from, to).filter(([k]) => numbers.has(k)).length;
    // The full draw is the positive control. Rotating and admitting a mode
    // can legitimately take the same square root again, so count it separately.
    assert.equal(dispersions(actual, roots.mock.calls.length), count);
    const waves = modes.flatMap((mode) => {
      const k = AutoMovieGeometryMath.hypot(mode.vector.x, mode.vector.z);
      const amplitude = mode.amplitude * Math.SQRT2 * Math.abs(mode.vector.x / k);
      return amplitude === 0 ? [] : [{
        direction: mode.vector, amplitude, length: 2 * Math.PI / k,
        steepness: amplitude * k * 0.5, phase: mode.phase * 180 / Math.PI,
      }];
    });
    const admission = roots.mock.calls.length;
    const original = prepareFluidWaves({ ...gerstner(waves), level: 0 });
    assert.ok(original.success);
    const required = dispersions(admission, roots.mock.calls.length);
    const extra = dispersions(0, actual) - required;
    assert.deepEqual(result.warnings, original.warnings);
    assert.equal(result.value.crest, original.value.crest);
    assert.equal(result.value.reach, original.value.reach);
    for (const t of [-1, 0, 0.375, 2]) {
      assert.deepEqual(result.value.at(2, -1, t), original.value.at(2, -1, t));
      assert.deepEqual(result.value.particle(2, -1, t), original.value.particle(2, -1, t));
    }
    assert.deepEqual({ extra, gravityRoots, caps }, { extra: 0, gravityRoots: 1, caps: 1 });
  } finally {
    limits.mockRestore();
    roots.mockRestore();
  }
});

test.each([1, 2, 3])("gives %i waves the variance of the Phillips spectrum in their bands", (count) => {
  for (const seed of ["wind", "bay"]) {
    const prepared = prepareFluidWaves(sea({ count, seed, choppiness: 0 }));
    assert.ok(prepared.success);
    const scale: number = 9.80665 / 16;
    // The integral of 0.00405 exp(-(s / k)²) / k³ up to a wavenumber.
    const below = (k: number): number => (0.00405 * Math.exp(-((scale / k) ** 2))) / (2 * scale * scale);
    const [lowest, highest] = [scale / Math.sqrt(746), Math.PI];
    const bound = (band: number): number => lowest * (highest / lowest) ** (band / count);
    const { waves } = prepared.value.spectrum();
    assert.equal(waves.length, count);
    for (const [band, { kx, kz, amplitude }] of waves.entries()) {
      // The wind blows along X, and the energy goes with twice the squared cosine to it.
      const cosine: number = Math.abs(kx) / Math.hypot(kx, kz);
      const variance: number = (amplitude / (Math.SQRT2 * cosine)) ** 2 / 2;
      const expected: number = below(bound(band + 1)) - below(bound(band));
      // Eight nodes in each doubling keep the error below 1.5e-6 of the whole variance.
      close(variance, expected, 1.5e-6 * below(highest));
    }
  }
});

test("lowers a wind sea to waves bounded by their crest", () => {
  const prepared = prepareFluidWaves(sea({ count: 8 }));
  assert.ok(prepared.success);
  assert.ok(prepared.value.crest > 0);
  for (const [x, z, t] of [[0, 0, 0], [3, -1, 0.5], [-7, 2, 4]] as const) {
    const height: number = prepared.value.at(x, z, t).height;
    assert.ok(Math.abs(height) <= prepared.value.crest, `${height}`);
  }
});

test("tells the greatest choppiness of a sea whose crests could fold, at any scale of length", () => {
  for (const scale of [1, 40]) {
    const rough = (choppiness: number): ReturnType<typeof prepareFluidWavesModule.prepareFluidWaves> => prepareFluidWavesModule.prepareFluidWaves(
      sea({ wind: { x: 0, y: 0, z: 12 * scale }, shortest: 0.3 * scale, choppiness }),
      9.80665 * scale,
    );
    const limited = rough(1);
    assert.ok(limited.success);
    assert.equal(limited.warnings?.length, 1);
    const [{ cause, axis, severity, value, feasible }] = limited.warnings;
    assert.deepEqual([cause, axis, severity, value], ["steepness", "choppiness", "warning", 1]);
    assert.ok(feasible !== null && feasible.maximum !== null);
    assert.ok(feasible.maximum > 0 && feasible.maximum < 1);
    // The sea that is played is the one of the greatest choppiness, which itself is stated in silence.
    for (const choppiness of [feasible.maximum, feasible.maximum / 2]) {
      const stated = rough(choppiness);
      assert.ok(stated.success);
      assert.equal(stated.warnings, undefined);
      close(stated.value.reach / limited.value.reach, choppiness / feasible.maximum, 1e-12);
    }
  }
});

test("keeps zero-choppiness sea particles over their rest coordinates", () => {
  const prepared = prepareFluidWaves(sea({ count: 8, choppiness: 0 }));
  assert.ok(prepared.success);
  const point = prepared.value.particle(1.25, -3.5, 2);
  assert.equal(point.x, 1.25);
  assert.equal(point.z, -3.5);
});

test("#8152: admits near-unit dyadic steepness prefixes below one and refuses the first offending wave", () => {
  const unitWave = (steepness: number): IAutoMovieFluidWavesGerstner.IWave => ({
    direction: { x: 1, y: 0, z: 0 },
    amplitude: 1,
    length: 2 * Math.PI,
    steepness,
    phase: 0,
  });
  const base: number = 1 - Number.EPSILON / 2; // 1 - 2^-53
  const step: number = Number.EPSILON / 8; // 2^-55 (below half an ulp at base)
  // Confirm the binary64 rounding hazard itself: base + step === base in float64.
  assert.equal(base + step, base);

  // Three increments: exact sum = 1 - 2^-55 < 1 (rounds to 1 in binary64, yet strictly valid).
  const threeValid = AutoMoviePhysicsFluidWaves.prepare(
    gerstner([unitWave(base), unitWave(step), unitWave(step), unitWave(step)]),
    9.80665,
  );
  assert.equal(threeValid.success, true);
  assert.equal(threeValid.warnings, undefined);
  const crest = threeValid.value.at(0, 0, 0);
  assert.equal(crest.height, 6);
  assert.deepEqual(crest.normal, { x: 0, y: 1, z: 0 });

  // Four increments: exact sum = 1 -> refused at exact waves[4].steepness, public fallback is still water.
  const fourExact = AutoMoviePhysicsFluidWaves.prepare(
    gerstner([unitWave(base), unitWave(step), unitWave(step), unitWave(step), unitWave(step)]),
    9.80665,
  );
  assert.equal(fourExact.success, false);
  assert.equal(fourExact.errors.length, 1);
  assert.equal(fourExact.errors[0]!.cause, "steepness");
  assert.equal(fourExact.errors[0]!.axis, "waves[4].steepness");
  assert.equal(fourExact.errors[0]!.value, step);
  assert.equal(fourExact.value.crest, 0);
  assert.equal(fourExact.value.reach, 0);
  assert.deepEqual(fourExact.value.at(1.5, -2, 0.3), {
    height: 2,
    normal: { x: 0, y: 1, z: 0 },
    velocity: { x: 0, y: 0, z: 0 },
  });

  // Five increments: exact sum = 1 + 2^-55 > 1 -> still refused at FIRST offending index waves[4].steepness.
  const fiveOver = AutoMoviePhysicsFluidWaves.prepare(
    gerstner([
      unitWave(base),
      unitWave(step),
      unitWave(step),
      unitWave(step),
      unitWave(step),
      unitWave(step),
    ]),
    9.80665,
  );
  assert.equal(fiveOver.success, false);
  assert.equal(fiveOver.errors[0]!.axis, "waves[4].steepness");
  assert.equal(fiveOver.errors[0]!.value, step);

  // Reordered prefixes: small increments before base produce the same exact verdict and first offending index.
  const reorderedValid = prepareFluidWaves(
    gerstner([unitWave(step), unitWave(step), unitWave(step), unitWave(base)]),
  );
  assert.equal(reorderedValid.success, true);
  const reorderedInvalid = prepareFluidWaves(
    gerstner([unitWave(step), unitWave(step), unitWave(step), unitWave(step), unitWave(base)]),
  );
  assert.equal(reorderedInvalid.success, false);
  assert.equal(reorderedInvalid.axis, "waves[4].steepness");
  assert.equal(reorderedInvalid.value, base);

  // Half-ulp tie below 1: 0.5 + (0.5 - 2^-54) = 1 - 2^-54 < 1 (rounds to 1 in binary64, yet strictly valid).
  const halfMinus: number = 0.5 - Number.EPSILON / 4;
  const halfTieValid = prepareFluidWaves(gerstner([unitWave(0.5), unitWave(halfMinus)]));
  assert.equal(halfTieValid.success, true);
  const halfTieInvalid = prepareFluidWaves(
    gerstner([unitWave(0.5), unitWave(halfMinus), unitWave(Number.EPSILON / 4)]),
  );
  assert.equal(halfTieInvalid.success, false);
  assert.equal(halfTieInvalid.axis, "waves[2].steepness");

  // Direct exact accumulator unit check: deficitDown() is strictly positive and <= true dyadic deficit.
  const exact = createExactSteepness();
  exact.add(base);
  for (let i: number = 0; i < 3; ++i) exact.add(step);
  assert.equal(exact.reachesOne(), false);
  assert.equal(exact.deficitDown(), step);
  exact.add(step);
  assert.equal(exact.reachesOne(), true);

  // Sub-ulp non-power-of-two deficit rounds strictly downward (never above exact 1 - sum).
  const tight = createExactSteepness();
  tight.add(base);
  tight.add(Number.MIN_VALUE);
  assert.equal(tight.reachesOne(), false);
  const conservative: number = tight.deficitDown();
  assert.ok(conservative > 0 && conservative < Number.EPSILON / 2);

  // Outward fast-filter control at N=8 and 2N=16 normal waves summing to 0.5:
  // each wave is read once without triggering ambiguous replay.
  for (const count of [8, 16]) {
    let steepnessReads: number = 0;
    const waves: IAutoMovieFluidWavesGerstner.IWave[] = Array.from({ length: count }, () => ({
      direction: { x: 1, y: 0, z: 0 },
      amplitude: 0.5 / count,
      length: 2 * Math.PI,
      get steepness(): number {
        ++steepnessReads;
        return 0.5 / count;
      },
      phase: 0,
    }));
    const normal = AutoMoviePhysicsFluidWaves.prepare(gerstner(waves), 9.80665);
    assert.equal(normal.success, true);
    // Zero ambiguous replay reads: wave.steepness is read strictly once per wave (count reads).
    assert.equal(steepnessReads, count);
  }

  // Finding 4: separate authored dyadic admission from packed contraction margin (k=3 vs k=1).
  // Authored sum is 1 - 2^-55 < 1 (valid), while exact packed sum for k=3 is
  // 3 * round((1 - 2^-53)/3) + 3 * 2^-55 = 1 + 2^-55 > 1 -> prepare succeeds and forward particle
  // works, while Eulerian inverse readers fail closed with RangeError before accepting even zero residual.
  const k3Unresolved = AutoMoviePhysicsFluidWaves.prepare(
    gerstner([
      { direction: { x: 1, y: 0, z: 0 }, amplitude: 1, length: (2 * Math.PI) / 3, steepness: base, phase: 0 },
      unitWave(step),
      unitWave(step),
      unitWave(step),
    ]),
    9.80665,
  );
  assert.equal(k3Unresolved.success, true);
  assert.equal(k3Unresolved.warnings, undefined);
  assert.deepEqual(k3Unresolved.value.particle(0, 0, 0), { x: 0, y: 6, z: 0 });
  assert.throws(() => k3Unresolved.value.at(0, 0, 0), RangeError);
  assert.throws(() => k3Unresolved.value.frame(0)(0, 0), RangeError);
  assert.throws(() => k3Unresolved.value.ground(0).height(0, 0), RangeError);
});

test("counts conversions from wind modes to wave tables", () => {
  const g: number = 9.80665;
  const OrigFloat64 = globalThis.Float64Array;
  const OrigInt32 = globalThis.Int32Array;
  const bytesByCount = new Map<number, number>();

  // Verify why rounded length = (2*pi)/k must be preserved for bit identity:
  // at k = prev(2*pi), RN((2*pi) / RN((2*pi)/k)) differs from k by 2 ulps.
  const tau: number = 2 * Math.PI;
  const prevTau: number = AutoMovieGeometryMath.adjacentFloat64(tau, false);
  const roundedLen: number = tau / prevTau;
  assert.notEqual(tau / roundedLen, prevTau);

  for (const count of [8, 16]) {
    let f64Count: number = 0;
    let i32Count: number = 0;
    let bytes: number = 0;
    const WrappedF64 = new Proxy(OrigFloat64, {
      construct(target, argArray, newTarget) {
        const inst = Reflect.construct(target, argArray, newTarget) as Float64Array;
        ++f64Count;
        bytes += inst.byteLength;
        return inst;
      },
    });
    const WrappedI32 = new Proxy(OrigInt32, {
      construct(target, argArray, newTarget) {
        const inst = Reflect.construct(target, argArray, newTarget) as Int32Array;
        ++i32Count;
        bytes += inst.byteLength;
        return inst;
      },
    });
    const drawSpy = vi.spyOn(AutoMovieGeometrySpectralField, "drawSpatial");
    const sqrtSpy = vi.spyOn(Math, "sqrt");
    const minSpy = vi.spyOn(Math, "min");
    try {
      (globalThis as { Float64Array: typeof Float64Array }).Float64Array = WrappedF64;
      (globalThis as { Int32Array: typeof Int32Array }).Int32Array = WrappedI32;
      const direct = AutoMoviePhysicsFluidWaves.prepare(sea({ count, choppiness: 0.5 }), g);
      assert.equal(direct.success, true);
      assert.equal(drawSpy.mock.calls.length, 1);
      assert.equal(sqrtSpy.mock.calls.filter(([v]) => v === g).length, 1);
      assert.equal(minSpy.mock.calls.filter(([v, m]) => v === 0.5 && m > 0.5).length, 1);
      // 1 compact mode buffer (6*N) + <= 26 packed/scratch Float64Arrays + 1 Int32Array.
      assert.ok(f64Count <= 27, `N=${count}: wind sea Float64Array count ${f64Count} > 27`);
      assert.ok(i32Count <= 1, `N=${count}: wind sea Int32Array count ${i32Count} > 1`);
      bytesByCount.set(count, bytes);

      // Zero-choppiness wind sea skips the packed 4*D Jacobian Float64Array, separate anglesAt
      // Float64Array, and displaced Int32Array index buffer.
      f64Count = 0;
      i32Count = 0;
      let flatBytes: number = 0;
      const prevBytes: number = bytes;
      bytes = 0;
      const flatWind = AutoMoviePhysicsFluidWaves.prepare(sea({ count, choppiness: 0 }), g);
      flatBytes = bytes;
      bytes = prevBytes;
      assert.equal(flatWind.success, true);
      assert.equal(i32Count, 0);
      assert.ok(f64Count <= 23, `N=${count}: flat wind sea Float64Array count ${f64Count} > 23`);
      assert.ok(
        flatBytes < prevBytes,
        `N=${count}: flat wind sea bytes (${flatBytes}) must be strictly below displaced wind bytes (${prevBytes})`,
      );

      // Mixed-mode authored Gerstner check: half displaced + half flat waves allocates packed 4*D
      // Jacobian + Int32Array proportional strictly to the displaced count D = count / 2.
      const mixedWaves: IAutoMovieFluidWavesGerstner.IWave[] = Array.from({ length: count }, (_, i) => ({
        direction: { x: 1, y: 0, z: 0 },
        amplitude: 0.25 / count,
        length: 2 * Math.PI,
        steepness: i % 2 === 0 ? 0.4 / count : 0,
        phase: 0,
      }));
      const fullDisplacedWaves: IAutoMovieFluidWavesGerstner.IWave[] = mixedWaves.map((w) => ({
        ...w,
        steepness: 0.4 / count,
      }));
      bytes = 0;
      const mixedRes = AutoMoviePhysicsFluidWaves.prepare(gerstner(mixedWaves), g);
      const mixedBytes: number = bytes;
      bytes = 0;
      const fullRes = AutoMoviePhysicsFluidWaves.prepare(gerstner(fullDisplacedWaves), g);
      const fullBytes: number = bytes;
      assert.equal(mixedRes.success, true);
      assert.equal(fullRes.success, true);
      // Half as many displaced waves saves exactly (count / 2) * (4 * 8 + 4) = 18 * count bytes
      // from packed 4D Jacobian Float64Array + Int32Array displaced indices.
      assert.equal(fullBytes - mixedBytes, (count / 2) * (4 * 8 + 4));

      // Capped choppiness still succeeds with warning only on cap.
      const capped = AutoMoviePhysicsFluidWaves.prepare(
        sea({ wind: { x: 0, y: 0, z: 12 }, shortest: 0.3, count, choppiness: 1 }),
        g,
      );
      assert.equal(capped.success, true);
      assert.equal(capped.warnings?.length, 1);
      assert.equal(capped.warnings![0]!.severity, "warning");
    } finally {
      (globalThis as { Float64Array: typeof Float64Array }).Float64Array = OrigFloat64;
      (globalThis as { Int32Array: typeof Int32Array }).Int32Array = OrigInt32;
      drawSpy.mockRestore();
      sqrtSpy.mockRestore();
      minSpy.mockRestore();
    }
  }

  // Linear O(N) byte growth between N = 8 and 2N = 16.
  const b8: number = bytesByCount.get(8)!;
  const b16: number = bytesByCount.get(16)!;
  assert.ok(b16 > b8 && b16 - b8 <= (8 * 27 + 4) * 8, `wind bytes ${b8} -> ${b16}`);

  // Low-work refusal & zero-active-mode lazy-`modes` controls: neither early refusals nor a
  // drawn band whose Phillips density underflows to 0 on all modes allocates any typed buffers.
  for (const count of [8, 16]) {
    let refusedF64: number = 0;
    let refusedI32: number = 0;
    (globalThis as { Float64Array: typeof Float64Array }).Float64Array = new Proxy(OrigFloat64, {
      construct(target, argArray, newTarget) {
        ++refusedF64;
        return Reflect.construct(target, argArray, newTarget);
      },
    });
    (globalThis as { Int32Array: typeof Int32Array }).Int32Array = new Proxy(OrigInt32, {
      construct(target, argArray, newTarget) {
        ++refusedI32;
        return Reflect.construct(target, argArray, newTarget);
      },
    });
    try {
      const ws: number = 4;
      const lowest: number = (g / ws / ws) / Math.sqrt(746);
      const underflowShortest: number = (2 * Math.PI) / (lowest * 1.0001);
      const zeroMode = AutoMoviePhysicsFluidWaves.prepare(
        sea({ seed: "zero-mode", wind: { x: ws, y: 0, z: 0 }, shortest: underflowShortest, count, choppiness: 0.5 }),
        g,
      );
      assert.equal(zeroMode.success, false);
      assert.equal(zeroMode.errors[0]!.axis, "wind");
      for (const bad of [
        sea({ wind: { x: 0, y: 0, z: 0 }, count }),
        sea({ shortest: 0, count }),
        sea({ choppiness: 2, count }),
        gerstner([]),
        gerstner([{ ...WAVE, amplitude: 0 }]),
      ]) {
        const refused = AutoMoviePhysicsFluidWaves.prepare(bad, g);
        assert.equal(refused.success, false);
      }
      assert.equal(AutoMoviePhysicsFluidWaves.prepare(sea({ count }), 0).success, false);
    } finally {
      (globalThis as { Float64Array: typeof Float64Array }).Float64Array = OrigFloat64;
      (globalThis as { Int32Array: typeof Int32Array }).Int32Array = OrigInt32;
    }
    assert.equal(refusedF64, 0, `N=${count}: refused & zero-mode wind prepares must allocate 0 Float64Arrays`);
    assert.equal(refusedI32, 0, `N=${count}: refused & zero-mode wind prepares must allocate 0 Int32Arrays`);
  }
});
