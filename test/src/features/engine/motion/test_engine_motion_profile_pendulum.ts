import { AutoMovieEngineMotionProfile } from "@automovie/engine";
import type {
  IAutoMovieMotionProfile,
  IAutoMovieMotionProfilePendulum,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { nclose } from "../../internal/nclose";

/**
 * The pendulum profile is the exact libration of a rigid pendulum at any
 * amplitude, with no drift however long it swings (#4329, G13).
 *
 * Scenarios, for a body of ω = 2 rad/s (m g A / I = 4) hung at 10 degrees:
 *
 * 1. Released 90 degrees from rest, its period is `4 K(1/2) / ω` with `K(1/2) =
 *    1.8540746773013719` (the lemniscate constant over √2), 1.18034 times the
 *    small-swing period.
 * 2. It passes rest at a quarter period, the mirror of its release at a half, and
 *    its release again after 1, 10, 100 and 1000 periods, to 1e-9 degrees.
 * 3. Energy is conserved at every sample over a thousand periods: `θ'^2 = 2 ω^2
 *    (cos θ - cos θ0)` in radians.
 * 4. Its acceleration is `-ω^2 sin θ` and its rate the central difference of its
 *    value.
 * 5. A 2 degree release agrees with `θ0 cos(ω t)` to the size of the cubic
 *    correction, `θ0^3 / 16` times a few.
 * 6. Releases at 179.9 and -120 degrees from rest still return to their release
 *    after a period; a release at 180 degrees from rest throws.
 * 7. Samples are the same bits in any order and from a second plan.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Prepares pendulum plans through the public owner and reads values, rates and accelerations; a period off the elliptic integral, a swing that drifts or loses energy, a wrong derivative, or a refused well boundary accepted is caught.
 * @evidence contracts/development/testing.md#independent-expectations The period uses the published value of K(1/2), independent of the code's Cephes routine; passing rest at a quarter period, the energy integral and the equation of motion are properties of the exact solution, not of the implementation.
 * @evidence contracts/development/common.md#meaningful-documentation States the body, the releases and the invariants checked at long times.
 */
export function test_engine_motion_profile_pendulum(): void {
  const findings: string[] = [];
  function close(a: number, b: number, eps: number, what: string): void {
    if (!nclose(a, b, eps)) findings.push(`${what}: ${a}, not ${b}`);
  }
  const body: IAutoMovieMotionProfile.IBody = {
    mass: 4 / 9.80665,
    arm: 1,
    moment: 1,
    rest: 10,
  };
  const omega: number = AutoMovieEngineMotionProfile.frequency(body);
  close(omega, 2, 1e-15, "frequency");
  const release: IAutoMovieMotionProfilePendulum = {
    type: "pendulum",
    release: 100,
    start: 3,
    pendulum: body,
  };

  // 1. The period.
  const period: number = AutoMovieEngineMotionProfile.period(release);
  close(
    period,
    (4 * 1.8540746773013719) / omega,
    1e-13,
    "period at 90 degrees",
  );
  close(
    period / ((2 * Math.PI) / omega),
    1.1803405990160962,
    1e-12,
    "period ratio",
  );

  // 2. Quarter, half and whole periods, far out.
  const plan: IAutoMovieMotionProfile.IPlan =
    AutoMovieEngineMotionProfile.prepare(release);
  close(plan.at(3 + period / 4).value, 10, 1e-9, "rest at a quarter period");
  close(plan.at(3 + period / 2).value, -80, 1e-9, "mirror at a half period");
  for (const n of [1, 10, 100, 1000])
    close(
      plan.at(3 + n * period).value,
      100,
      1e-9,
      `release after ${n} periods`,
    );

  // 3 and 4. Energy, equation of motion and derivative.
  const theta0: number = Math.PI / 2;
  for (let k: number = 1; k <= 400; k++) {
    const t: number = 3 + k * 5.123;
    const state: IAutoMovieMotionProfile.IState = plan.at(t);
    const theta: number = ((state.value - 10) * Math.PI) / 180;
    const rate: number = (state.rate * Math.PI) / 180;
    close(
      rate * rate,
      2 * omega * omega * (Math.cos(theta) - Math.cos(theta0)),
      1e-10,
      `energy at ${t}`,
    );
    close(
      (state.acceleration * Math.PI) / 180,
      -omega * omega * Math.sin(theta),
      1e-10,
      `equation of motion at ${t}`,
    );
  }
  const h: number = 1e-6;
  for (const t of [3.4, 4.1, 5.7]) {
    const derivative: number =
      (plan.at(t + h).value - plan.at(t - h).value) / (2 * h);
    close(plan.at(t).rate, derivative, 1e-4, `rate at ${t}`);
  }

  // 5. The small swing.
  const small: IAutoMovieMotionProfile.IPlan =
    AutoMovieEngineMotionProfile.prepare({ ...release, release: 12 });
  const amplitude: number = (2 * Math.PI) / 180;
  for (const t of [3.2, 3.9, 4.6]) {
    const linear: number = 10 + 2 * Math.cos(omega * (t - 3));
    close(
      small.at(t).value,
      linear,
      ((4 * amplitude ** 3 * 180) / Math.PI / 16) * (1 + omega * (t - 3)),
      `small swing at ${t}`,
    );
  }

  // 6. Near the inverted balance, the other side, and past it.
  for (const offset of [179.9, -120]) {
    const wide: IAutoMovieMotionProfilePendulum = {
      ...release,
      release: 10 + offset,
    };
    const widePlan: IAutoMovieMotionProfile.IPlan =
      AutoMovieEngineMotionProfile.prepare(wide);
    const widePeriod: number = AutoMovieEngineMotionProfile.period(wide);
    close(
      widePlan.at(3 + widePeriod).value,
      10 + offset,
      1e-6,
      `period at ${offset}`,
    );
    close(
      widePlan.at(3 + widePeriod / 2).value,
      10 - offset,
      1e-6,
      `half at ${offset}`,
    );
  }
  TestValidator.error("a release at the inverted balance throws", (): unknown =>
    AutoMovieEngineMotionProfile.prepare({ ...release, release: 190 }),
  );

  // 7. Determinism.
  const again: IAutoMovieMotionProfile.IPlan =
    AutoMovieEngineMotionProfile.prepare(release);
  const times: number[] = [9.5, 3.1, 1000.25, 4.75, 3];
  TestValidator.equals(
    "pendulum samples bit for bit in any order",
    times.map((t: number): number => plan.at(t).value),
    [...times]
      .reverse()
      .map((t: number): number => again.at(t).value)
      .reverse(),
  );

  TestValidator.equals(
    "the pendulum is exact and does not drift",
    findings,
    [],
  );
}
