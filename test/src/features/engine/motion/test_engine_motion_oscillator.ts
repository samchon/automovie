import { AutoMovieEngineMotionOscillator } from "@automovie/engine";
import type {
  IAutoMovieMotionOscillator,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * The free damped oscillator reads the exact solution of `x'' + 2ζω x' + ω² x =
 * 0` at any elapsed time, and its peak names the turning point of a release
 * from rest.
 *
 * Scenarios:
 *
 * 1. Underdamped (3 Hz, ζ = 0.7) from a displacement and a rate, the state at
 *    0.05, 0.2 and 0.6 s equals `e^(-ζωt)(x0 cos ω_d t + (v0 + ζω x0) sin(ω_d
 *    t) / ω_d)` and its derivative, per axis.
 * 2. Critically damped from rest with a unit rate, the displacement is `t
 *    e^(-ωt)`; overdamped (ζ = 2), `(e^(s₁t) - e^(s₂t)) / (s₁ - s₂)`.
 * 3. The peak of each regime is where the rate of a unit release returns to zero,
 *    and its reach is the displacement there: `atan2(ω_d, ζω) / ω_d`, `1 / ω`
 *    (reach `1 / (e ω)`) and `ln(s₂ / s₁) / (s₁ - s₂)`.
 * 4. Advancing in two steps equals advancing once, so a read never depends on the
 *    step it is taken at.
 * 5. A frequency that is not positive or a negative damping ratio throws.
 * 6. The 2 % settling time is `ln(50) / ζω` under damping and `ln(50) / |s₁|`
 *    above critical damping, and an undamped spring never settles.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the three damping regimes, the peak and the step independence.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public owner's advance and peak and compares them with the textbook solutions.
 * @evidence contracts/development/testing.md#independent-expectations Every expected value is written from the closed-form solution of the oscillator equation, not from the engine kernel.
 */
export function test_engine_motion_oscillator(): void {
  const frequency: number = 3;
  const w: number = 2 * Math.PI * frequency;

  // 1. Underdamped from (x0, v0).
  const zeta: number = 0.7;
  const wd: number = w * Math.sqrt(1 - zeta * zeta);
  const x0: IAutoMovieVector3 = { x: 0.1, y: -0.05, z: 0 };
  const v0: IAutoMovieVector3 = { x: -1, y: 2, z: 0.5 };
  function under(a: number, b: number, t: number): readonly [number, number] {
    const e: number = Math.exp(-zeta * w * t);
    const c: number = Math.cos(wd * t);
    const s: number = Math.sin(wd * t);
    const k: number = (b + zeta * w * a) / wd;
    return [
      e * (a * c + k * s),
      e * (-zeta * w * (a * c + k * s) + (-a * wd * s + k * wd * c)),
    ];
  }
  for (const t of [0.05, 0.2, 0.6]) {
    const read: IAutoMovieMotionOscillator.IState =
      AutoMovieEngineMotionOscillator.advance({
        frequency,
        damping: zeta,
        state: { value: x0, rate: v0 },
        seconds: t,
      });
    const x: readonly [number, number] = under(x0.x, v0.x, t);
    const y: readonly [number, number] = under(x0.y, v0.y, t);
    const z: readonly [number, number] = under(x0.z, v0.z, t);
    TestValidator.predicate(
      `the underdamped state at ${t} s is the closed form`,
      vclose(read.value, { x: x[0], y: y[0], z: z[0] }, 1e-12) &&
        vclose(read.rate, { x: x[1], y: y[1], z: z[1] }, 1e-10),
    );
  }

  // 2. Critical and overdamped unit releases.
  const unit: IAutoMovieMotionOscillator.IState = {
    value: { x: 0, y: 0, z: 0 },
    rate: { x: 1, y: 0, z: 0 },
  };
  const t: number = 0.13;
  const critical: number = AutoMovieEngineMotionOscillator.advance({
    frequency,
    damping: 1,
    state: unit,
    seconds: t,
  }).value.x;
  const split: number = w * Math.sqrt(3);
  const s1: number = -2 * w + split;
  const s2: number = -2 * w - split;
  const over: number = AutoMovieEngineMotionOscillator.advance({
    frequency,
    damping: 2,
    state: unit,
    seconds: t,
  }).value.x;
  TestValidator.predicate(
    "critical and overdamped releases are their closed forms",
    nclose(critical, t * Math.exp(-w * t), 1e-12) &&
      nclose(over, (Math.exp(s1 * t) - Math.exp(s2 * t)) / (s1 - s2), 1e-12),
  );

  // 3. The peak of each regime.
  const expected: readonly {
    damping: number;
    seconds: number;
    reach: number | null;
  }[] = [
    { damping: zeta, seconds: Math.atan2(wd, zeta * w) / wd, reach: null },
    { damping: 1, seconds: 1 / w, reach: 1 / (Math.E * w) },
    { damping: 2, seconds: Math.log(s2 / s1) / (s1 - s2), reach: null },
  ];
  for (const row of expected) {
    const peak: IAutoMovieMotionOscillator.IPeak =
      AutoMovieEngineMotionOscillator.peak({ frequency, damping: row.damping });
    const there: IAutoMovieMotionOscillator.IState =
      AutoMovieEngineMotionOscillator.advance({
        frequency,
        damping: row.damping,
        state: unit,
        seconds: peak.seconds,
      });
    TestValidator.predicate(
      `the peak at damping ${row.damping} is the unit release's turning point`,
      nclose(peak.seconds, row.seconds, 1e-12) &&
        nclose(there.rate.x, 0, 1e-12) &&
        nclose(peak.reach, there.value.x, 1e-15) &&
        (row.reach === null || nclose(peak.reach, row.reach, 1e-12)),
    );
  }

  // 4. Two steps equal one.
  const half: IAutoMovieMotionOscillator.IState =
    AutoMovieEngineMotionOscillator.advance({
      frequency,
      damping: zeta,
      state: { value: x0, rate: v0 },
      seconds: 0.17,
    });
  const twice: IAutoMovieMotionOscillator.IState =
    AutoMovieEngineMotionOscillator.advance({
      frequency,
      damping: zeta,
      state: half,
      seconds: 0.23,
    });
  const once: IAutoMovieMotionOscillator.IState =
    AutoMovieEngineMotionOscillator.advance({
      frequency,
      damping: zeta,
      state: { value: x0, rate: v0 },
      seconds: 0.4,
    });
  TestValidator.predicate(
    "advancing in two steps equals advancing once",
    vclose(twice.value, once.value, 1e-12) &&
      vclose(twice.rate, once.rate, 1e-10),
  );

  // 6. The settling time: the slowest exponential within 2 % of its start.
  TestValidator.predicate(
    "the settling time is the slowest exponential's decay to the share",
    nclose(
      AutoMovieEngineMotionOscillator.settling({
        frequency,
        damping: zeta,
        share: 0.02,
      }),
      Math.log(50) / (zeta * w),
      1e-12,
    ) &&
      nclose(
        AutoMovieEngineMotionOscillator.settling({
          frequency,
          damping: 2,
          share: 0.02,
        }),
        Math.log(50) / -s1,
        1e-12,
      ) &&
      AutoMovieEngineMotionOscillator.settling({
        frequency,
        damping: 0,
        share: 0.02,
      }) === Infinity,
  );

  // 5. Refusals.
  for (const spring of [
    { frequency: 0, damping: 0.5 },
    { frequency: 2, damping: -0.1 },
  ])
    TestValidator.error(`the spring ${JSON.stringify(spring)} throws`, () =>
      AutoMovieEngineMotionOscillator.peak(spring),
    );
}
