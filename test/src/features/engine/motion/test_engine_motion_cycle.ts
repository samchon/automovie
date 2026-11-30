import {
  AutoMovieEngineMotionCycle,
  AutoMovieEngineMotionTrajectory,
} from "@automovie/engine";
import type {
  IAutoMovieMotionCycle,
  IAutoMovieSpeedProfile,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * A cycle counts turns as a closed form of film seconds: at a constant
 * frequency, or once per stride along a speed profile with the stride length a
 * piecewise-linear function of speed.
 *
 * Scenarios:
 *
 * 1. A 2 Hz cycle from 1 s with offset 0.25 makes 0.25 + 2 (t - 1) turns until its
 *    end at 4 s, then holds; its phase, count, period and `when` follow.
 * 2. On a trapezoid profile (rest to rest, 2 m/s^2 up, 3 m/s^2 down, capped at 4
 *    m/s over 20 m) with one stride row of 1.6 m, the turns are the distance
 *    over 1.6 m at every second.
 * 3. With stride rows 1 m at 0 m/s and 3 m at 4 m/s, `L = 1 + v / 2`, the turns
 *    match the logarithmic integral `(1/a)[(v1 - v0)/c - (L0/c^2) ln((L0 + c
 *    v1)/(L0 + c v0))]` phase by phase.
 * 4. A slope of 1e-12 m per m/s agrees with the constant stride to 1e-9 turns, so
 *    the closed form does not cancel as the slope vanishes.
 * 5. A three-row table is continuous at its middle row while accelerating or
 *    braking, the period is `L(v) / v`, and `when` inverts `turns` to 1e-9 s.
 * 6. `fromTurns` publishes a caller's turns with the same phase and count.
 * 7. Turns read in shuffled order give the same bits. An empty or unordered table
 *    and a nonpositive frequency throw.
 * 8. A triangular profile's empty cruise can round before its start. The
 *    accelerating span owns the first arrival at the midpoint distance.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Builds time, distance and caller cycles through the public owner over real speed profiles and reads turns, phase, count, period and `when`; a wrong integral, a cancellation at small slopes, a jump at a table row, a broken inverse or an order-dependent read is caught.
 * @evidence contracts/development/testing.md#independent-expectations Constant strides give distance over stride exactly; the affine case uses the textbook logarithmic antiderivative evaluated directly at well-conditioned slopes, independent of the code's cancellation-free form; continuity and inversion are properties of any correct clock.
 * @evidence contracts/development/common.md#meaningful-documentation Names the clocks, profiles and tables and the closed form each is checked against.
 */
export function test_engine_motion_cycle(): void {
  const findings: string[] = [];
  function close(a: number, b: number, eps: number, what: string): void {
    if (!nclose(a, b, eps)) findings.push(`${what}: ${a}, not ${b}`);
  }

  // 1. A time cycle.
  const flap: IAutoMovieMotionCycle.IPlanned =
    AutoMovieEngineMotionCycle.fromTime({
      name: "flap",
      start: 1,
      end: 4,
      frequency: 2,
      offset: 0.25,
    });
  close(flap.turns(0), 0.25, 0, "time cycle before its start");
  close(flap.turns(2.3), 0.25 + 2 * 1.3, 1e-15, "time cycle turns");
  close(flap.phase(2.3), 0.85, 1e-12, "time cycle phase");
  close(flap.count(2.3), 2, 0, "time cycle count");
  close(flap.turns(9), 6.25, 0, "time cycle holds after its end");
  close(flap.period(2), 0.5, 0, "time cycle period");
  if (flap.period(5) !== Infinity) findings.push("a held cycle has a period");
  close(flap.when(3.25), 2.5, 1e-15, "time cycle inverse");
  if (flap.when(7) !== Infinity) findings.push("unreached turns have a second");

  // 2. A constant stride on a trapezoid.
  const profile: IAutoMovieSpeedProfile.IProfile =
    AutoMovieEngineMotionTrajectory.speedProfile({
      start: 0.5,
      speed: 0,
      acceleration: 2,
      deceleration: 3,
      stretches: [{ kind: "distance", length: 20, speed: 0, cap: 4 }],
    });
  const steady: IAutoMovieMotionCycle.IPlanned =
    AutoMovieEngineMotionCycle.fromDistance({
      name: "stride",
      profile,
      strides: [{ speed: 1, length: 1.6 }],
    });
  for (let k: number = 0; k <= 50; k++) {
    const t: number = 0.5 + ((profile.end - 0.5) * k) / 50;
    close(
      steady.turns(t),
      profile.at(t).distance / 1.6,
      1e-12,
      `constant stride at ${t}`,
    );
  }

  // 3. An affine stride against the logarithmic antiderivative.
  const affine: IAutoMovieMotionCycle.IPlanned =
    AutoMovieEngineMotionCycle.fromDistance({
      name: "stride",
      profile,
      strides: [
        { speed: 0, length: 1 },
        { speed: 4, length: 3 },
      ],
    });
  function logarithmic(v0: number, v1: number, a: number): number {
    const L0: number = 1;
    const c: number = 0.5;
    return (
      ((v1 - v0) / c -
        (L0 / (c * c)) * Math.log((L0 + c * v1) / (L0 + c * v0))) /
      a
    );
  }
  let expected: number = 0;
  for (const phase of profile.phases) {
    const v0: number = profile.at(phase.start).speed;
    const v1: number = profile.at(phase.end).speed;
    expected +=
      phase.acceleration === 0
        ? (v0 * (phase.end - phase.start)) / (1 + v0 / 2)
        : logarithmic(v0, v1, phase.acceleration);
    close(
      affine.turns(phase.end),
      expected,
      1e-12,
      `affine stride at ${phase.end}`,
    );
  }

  // 4. A vanishing slope.
  const nearly: IAutoMovieMotionCycle.IPlanned =
    AutoMovieEngineMotionCycle.fromDistance({
      name: "stride",
      profile,
      strides: [
        { speed: 0, length: 1.6 },
        { speed: 1, length: 1.6 + 1e-12 },
      ],
    });
  for (const t of [1, 2.2, 3.3, profile.end])
    close(nearly.turns(t), steady.turns(t), 1e-9, `vanishing slope at ${t}`);

  // 5. A three-row table: continuity, period and inverse.
  const table: IAutoMovieMotionCycle.IPlanned =
    AutoMovieEngineMotionCycle.fromDistance({
      name: "stride",
      profile,
      strides: [
        { speed: 0.5, length: 0.8 },
        { speed: 2, length: 1.5 },
        { speed: 3.5, length: 3 },
      ],
      offset: 0.5,
    });
  // Speed reaches 2 m/s one second after departure and 2/3 s before stopping.
  for (const crossing of [0.5 + 1, profile.end - 2 / 3]) {
    const left: number = table.turns(crossing - 1e-9);
    const right: number = table.turns(crossing + 1e-9);
    if (!(right >= left) || right - left > 2e-9 * (2 / 1.5) * 1.01)
      findings.push(`the table jumps at its middle row: ${left} to ${right}`);
    close(table.period(crossing), 1.5 / 2, 1e-12, "period at the middle row");
    close(
      table.when(table.turns(crossing)),
      crossing,
      1e-9,
      "inverse at the middle row",
    );
  }
  if (table.period(0.5) !== Infinity)
    findings.push("a stride at rest has a period");
  for (let k: number = 1; k < 40; k++) {
    const t: number = 0.5 + ((profile.end - 0.5) * k) / 40;
    close(table.when(table.turns(t)), t, 1e-9, `inverse at ${t}`);
  }
  close(
    table.count(profile.end),
    Math.floor(table.turns(profile.end)),
    0,
    "count",
  );

  // 6. Caller turns.
  const crank: IAutoMovieMotionCycle.IPlanned =
    AutoMovieEngineMotionCycle.fromTurns({
      name: "crank",
      offset: 0.75,
      turns: (t: number): number => 0.75 + Math.max(0, t) * 1.5,
      period: (): number => 1 / 1.5,
      when: (turns: number): number => Math.max(0, turns - 0.75) / 1.5,
    });
  close(crank.phase(1), 0.25, 1e-15, "caller phase");
  close(crank.count(1), 2, 0, "caller count");
  close(crank.count(0), 0, 0, "caller count at start");

  // 7. Determinism and refusals.
  const times: number[] = [3.1, 0.7, 5.5, 1.9, 2.4];
  TestValidator.equals(
    "distance cycles read bit for bit in any order",
    times.map((t: number): number => table.turns(t)),
    [...times]
      .reverse()
      .map((t: number): number => table.turns(t))
      .reverse(),
  );
  TestValidator.error("an empty stride table throws", (): unknown =>
    AutoMovieEngineMotionCycle.fromDistance({
      name: "x",
      profile,
      strides: [],
    }),
  );
  TestValidator.error("unordered stride rows throw", (): unknown =>
    AutoMovieEngineMotionCycle.fromDistance({
      name: "x",
      profile,
      strides: [
        { speed: 2, length: 1 },
        { speed: 1, length: 1 },
      ],
    }),
  );
  TestValidator.error("a nonpositive frequency throws", (): unknown =>
    AutoMovieEngineMotionCycle.fromTime({ name: "x", start: 0, frequency: 0 }),
  );

  const triangle: IAutoMovieSpeedProfile.IProfile =
    AutoMovieEngineMotionTrajectory.speedProfile({
      start: 0,
      speed: 0,
      acceleration: 2,
      deceleration: 2,
      stretches: [{ kind: "distance", length: 1, speed: 0, cap: 2 }],
    });
  const peak: number = triangle.phases[0]!.end;
  const triangleClock: IAutoMovieMotionCycle.IPlanned =
    AutoMovieEngineMotionCycle.fromDistance({
      name: "triangle",
      profile: triangle,
      strides: [{ speed: 0, length: 1.6 }],
    });
  const midpointTurns: number = 0.5 / 1.6;
  TestValidator.equals(
    "the accelerating span owns the triangular peak",
    [triangleClock.turns(peak), triangleClock.when(midpointTurns)],
    [midpointTurns, peak],
  );

  TestValidator.equals("cycles match their closed forms", findings, []);
}
