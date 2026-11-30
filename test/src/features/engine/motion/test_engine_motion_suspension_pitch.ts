import {
  AutoMovieEngineMotionSuspension,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionSuspension,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * `AutoMovieEngineMotionSuspension.prepare` pitches, rolls and heaves a sprung
 * body on its chassis under the chassis's acceleration, exactly and as a pure
 * function of time (gap G14 of the campaign's entity design).
 *
 * Before this owner existed no kernel moved a vehicle body on its springs: a
 * car braking hard kept zero pitch. The first scenario pins the dive that was
 * missing.
 *
 * Scenarios:
 *
 * 1. A car braking at 6 m/s² from 1 s dives nose down toward the steady pitch
 *    `gradient × 6 / g`, following the textbook step response of an underdamped
 *    oscillator at every second, at a 1/240 s and a 0.37 s knot step alike,
 *    with the jump given as a break.
 * 2. A constant lateral acceleration from the first second holds the body at its
 *    steady roll `gradient × a / g` throughout, to the right in a left turn; a
 *    mirrored turn rolls it the other way exactly.
 * 3. A vertical acceleration ramp `a_y = 2 t` leaves the body, once the start has
 *    decayed, on the ramp's exact lag `−2 t / ω² + 4ζ / ω³`.
 * 4. After `to` the body settles under the acceleration held there; before `from`
 *    it holds its start. Reads at 24 and 60 frames per second, shuffled and
 *    repeated, agree bitwise at their shared seconds.
 * 5. The offset's positive pitch turns the forward axis down and its positive roll
 *    turns the up axis to the right.
 * 6. A reversed interval, a zero knot step, a zero frequency and a negative
 *    damping ratio are refused.
 * 7. A zero-width interval reads its acceleration once and holds the settled value
 *    across all sample times.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the G14 dive, steady roll, ramp lag, held ends, read-order independence, offset signs and each refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls `prepare` on literal acceleration functions and suspension modes and reads its samples directly.
 * @evidence contracts/development/testing.md#independent-expectations The dive is the textbook underdamped step response, the roll its quasi-static value, the ramp lag the particular solution of a linear drive, all written out in the test; tolerances of 1e-9 sit far below the steady pitch of 1.2°.
 */
export function test_engine_motion_suspension_pitch(): void {
  const g: number = 9.80665;
  const pitch: IAutoMovieMotionSuspension.IRotation = {
    frequency: 1.5,
    damping: 0.4,
    gradient: 2,
  };
  const roll: IAutoMovieMotionSuspension.IRotation = {
    frequency: 1.8,
    damping: 0.5,
    gradient: 5,
  };
  const heave: IAutoMovieMotionSuspension.IHeave = {
    frequency: 1.4,
    damping: 0.3,
  };
  function car(
    acceleration: (seconds: number) => IAutoMovieVector3,
    extra: Partial<IAutoMovieMotionSuspension.IProps> = {},
  ): IAutoMovieMotionSuspension.IPrepared {
    const result:
      | IAutoMovieMotionSuspension.ISuccess
      | IAutoMovieMotionSuspension.IFailure =
      AutoMovieEngineMotionSuspension.prepare({
        acceleration,
        pitch,
        roll,
        heave,
        from: 0,
        to: 10,
        ...extra,
      });
    if (result.success === false) throw new Error(result.reason);
    return result.value;
  }

  // 1. The G14 dive under braking.
  function braking(seconds: number): IAutoMovieVector3 {
    return { x: 0, y: 0, z: seconds < 1 ? 0 : -6 };
  }
  const steady: number = (2 * 6) / g;
  const omega: number = 2 * Math.PI * pitch.frequency;
  const zeta: number = pitch.damping;
  const damped: number = omega * Math.sqrt(1 - zeta * zeta);
  for (const step of [1 / 240, 0.37]) {
    const body: IAutoMovieMotionSuspension.IPrepared = car(braking, {
      breaks: [1],
      step,
    });
    TestValidator.predicate(
      `level before braking at a ${step} s step`,
      body.sample(0.5).pitch === 0,
    );
    for (const seconds of [1.1, 1.3, 1.62, 2.4, 4, 9.5]) {
      const tau: number = seconds - 1;
      const response: number =
        steady *
        (1 -
          Math.exp(-zeta * omega * tau) *
            (Math.cos(damped * tau) +
              (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(damped * tau)));
      TestValidator.predicate(
        `dive at ${seconds} s with a ${step} s step`,
        nclose(body.sample(seconds).pitch, response, 1e-9),
      );
    }
  }
  const settled: IAutoMovieMotionSuspension.IPrepared = car(braking, {
    breaks: [1],
  });
  TestValidator.predicate(
    "the body dives to the steady pitch under braking",
    settled.sample(9.9).pitch > 1.2 &&
      nclose(settled.sample(9.9).pitch, steady, 1e-9),
  );

  // 2. Steady roll in a turn.
  const lateral: number = 4;
  const turning: IAutoMovieMotionSuspension.IPrepared = car(
    (): IAutoMovieVector3 => ({ x: lateral, y: 0, z: 0 }),
  );
  const mirrored: IAutoMovieMotionSuspension.IPrepared = car(
    (): IAutoMovieVector3 => ({ x: -lateral, y: 0, z: 0 }),
  );
  for (const seconds of [0, 0.7, 3.3, 10, 12])
    TestValidator.predicate(
      `steady roll at ${seconds} s`,
      nclose(turning.sample(seconds).roll, (5 * lateral) / g, 1e-12) &&
        mirrored.sample(seconds).roll === -turning.sample(seconds).roll,
    );

  // 3. A vertical ramp's lag.
  const w: number = 2 * Math.PI * heave.frequency;
  const ramp: IAutoMovieMotionSuspension.IPrepared = car(
    (seconds: number): IAutoMovieVector3 => ({ x: 0, y: 2 * seconds, z: 0 }),
    { to: 20 },
  );
  for (const seconds of [16, 18.25, 19.5])
    TestValidator.predicate(
      `heave lag on a ramp at ${seconds} s`,
      nclose(
        ramp.sample(seconds).heave,
        (-2 * seconds) / (w * w) + (4 * heave.damping) / (w * w * w),
        1e-9,
      ),
    );

  // 4. Held ends and read order.
  TestValidator.predicate(
    "after `to` the held braking keeps the dive",
    nclose(settled.sample(40).pitch, steady, 1e-12),
  );
  TestValidator.predicate(
    "before `from` the start holds",
    JSON.stringify(settled.sample(-5)) === JSON.stringify(settled.sample(0)),
  );
  const film: number[] = Array.from(
    { length: 241 },
    (_: unknown, i: number): number => i / 24,
  );
  const sequential: string[] = film.map((t: number): string =>
    JSON.stringify(settled.sample(t)),
  );
  TestValidator.predicate(
    "24 and 60 frame reads agree at shared seconds, shuffled and repeated",
    film
      .map((_: number, i: number): number => (i * 53) % film.length)
      .concat([0, 0, 120])
      .every(
        (i: number): boolean =>
          JSON.stringify(settled.sample(film[i]!)) === sequential[i],
      ) &&
      Array.from({ length: 121 }, (_: unknown, k: number): number => k).every(
        (k: number): boolean =>
          JSON.stringify(settled.sample((k * 5) / 60)) ===
          JSON.stringify(settled.sample((k * 2) / 24)),
      ),
  );

  // 5. Offset signs.
  const nose: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    settled.sample(5).offset.rotation,
    { x: 0, y: 0, z: 1 },
  );
  const top: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    turning.sample(5).offset.rotation,
    { x: 0, y: 1, z: 0 },
  );
  TestValidator.predicate(
    "positive pitch dives the nose and positive roll leans right",
    nose.y < 0 && top.x < 0,
  );

  // 6. Refusals.
  for (const [name, props] of [
    ["a reversed interval", { from: 3, to: 2 }],
    ["a zero knot step", { step: 0 }],
    ["a zero pitch frequency", { pitch: { ...pitch, frequency: 0 } }],
    ["a negative heave damping", { heave: { ...heave, damping: -0.1 } }],
  ] as const)
    TestValidator.predicate(
      `${name} is refused`,
      AutoMovieEngineMotionSuspension.prepare({
        acceleration: braking,
        pitch,
        roll,
        heave,
        from: 0,
        to: 10,
        ...props,
      }).success === false,
    );

  const readAt: number[] = [];
  const instant: IAutoMovieMotionSuspension.IPrepared = car(
    (seconds: number): IAutoMovieVector3 => {
      readAt.push(seconds);
      return { x: g / 5, y: -((2 * Math.PI * 1.4) ** 2) / 4, z: -g / 2 };
    },
    { from: 2, to: 2 },
  );
  for (const seconds of [3, 1, 2, 3]) {
    const state: IAutoMovieMotionSuspension.ISample = instant.sample(seconds);
    TestValidator.predicate(
      `the single settled suspension state at ${seconds}`,
      nclose(state.pitch, 1, 1e-12) &&
        nclose(state.roll, 1, 1e-12) &&
        nclose(state.heave, 0.25, 1e-12),
    );
  }
  TestValidator.equals(
    "the drive is read once at the single second",
    readAt,
    [2],
  );
}
