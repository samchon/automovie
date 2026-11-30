import {
  AutoMovieEngineMotionCycle,
  AutoMovieEngineMotionStride,
} from "@automovie/engine";
import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionGround,
  IAutoMovieMotionStride,
  IAutoMovieTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * `AutoMovieEngineMotionStride.plan` plants a limb at Raibert's neutral point
 * over Hildebrand stance windows and swings it between plants, as a pure
 * function of time.
 *
 * Scenarios:
 *
 * 1. A carrier walking straight at 1.5 m/s on a 1 Hz planned cycle, with a 0.6
 *    duty factor and a 0.25 touchdown share, plans stances at turns
 *    `k + 0.25` to `k + 0.85` covering the window and the swing beyond its end,
 *    each plant `v T_s / 2 = 0.45` m ahead of the mount's touchdown position,
 *    the closed form of Raibert's neutral point.
 * 2. A planted foot holds its plant; a swinging foot follows the minimum-jerk
 *    share horizontally and reaches the lift height at mid-swing; it leaves
 *    and meets each plant continuously.
 * 3. On a circular carrier path and a sloped ground each plant is the mount's
 *    world point at the stance's middle second, on the ground, facing the
 *    carrier's heading then.
 * 4. A mirrored carrier and mount give mirrored plants; a translated carrier
 *    and ground give translated plants; shuffled, repeated reads agree bitwise
 *    with sequential ones.
 * 5. A cycle that stops mid-stride leaves its last foot planted for good,
 *    under the mount at the middle of that stance's part inside the window.
 * 6. A duty factor of 0 or 1, a touchdown share of 1, a negative lift and a
 *    window that ends before it starts are refused.
 * 7. The head pitches at lift-off, the gait clock's origin or the leading
 *    touchdown, at the timing's own sign and number of beats.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the stance windows, the neutral point, the swing's quintic and lift, curved and sloped carriers, the mirror, translation and order properties, a stopped cycle and every refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls `plan` on literal carriers, constant-frequency planned cycles and grounds and reads the returned stances and samples directly. Reads `headPitch` at phases chosen independently of the stride plan.
 * @evidence contracts/development/testing.md#independent-expectations Stance times come from the cycle's literal frequency and start, plants from the hand-written carrier at each middle second, the 0.45 m lead from `v T_s / 2`, and the swing from the minimum-jerk polynomial and `sin(π u)` written out in the test.
 */
export function test_engine_motion_stride_plan(): void {
  const pitch = AutoMovieEngineMotionStride.headPitch;
  TestValidator.predicate(
    "support pitch peaks nose-up at lift-off and repeats twice per stride",
    pitch("support", 12, 3.1875, 0.1875) === -12 &&
      pitch("support", 12, 3.4375, 0.1875) === 12 &&
      nclose(pitch("support", 12, 3.25, 0.1875), -12 * Math.SQRT1_2, 1e-12),
  );
  TestValidator.predicate(
    "bob pitch follows the clock origin twice per stride",
    pitch("bob", 12, 0, 0.125) === -12 && pitch("bob", 12, 0.25, 0.125) === 12,
  );
  TestValidator.predicate(
    "lead pitch peaks nose-down at the leading touchdown once per stride",
    pitch("lead", 12, -1.3125, 0.6875) === 12 &&
      pitch("lead", 12, -0.8125, 0.6875) === -12,
  );

  const speed: number = 1.5;
  // A 1 Hz stride cycle that started 10 s before the window: turns = t + 10,
  // so stance index K touches down at film second K − 10 + 0.25.
  const cycle: IAutoMovieMotionCycle.IPlanned =
    AutoMovieEngineMotionCycle.fromTime({
      name: "stride",
      start: -10,
      frequency: 1,
    });
  const footfall: IAutoMovieMotionCycle.IFootfall = {
    effector: "foreLeft",
    touchdown: 0.25,
    duty: 0.6,
  };
  const straight: (seconds: number) => IAutoMovieTransform = (
    seconds: number,
  ): IAutoMovieTransform => frame(0, 0, speed * seconds, 0);
  const base: IAutoMovieMotionStride.IProps = {
    carrier: straight,
    mount: { x: 0.2, y: 0.9, z: 0.3 },
    cycle,
    footfall,
    lift: 0.08,
    from: 0,
    to: 4,
  };

  // 1. Stance windows and the neutral point.
  const walk: IAutoMovieMotionStride.IPlan = planned(base);
  TestValidator.predicate(
    "stances from the one in progress at the start to the one after the last swing",
    JSON.stringify(
      walk.stances.map((s: IAutoMovieMotionStride.IStance): number => s.index),
    ) === JSON.stringify([9, 10, 11, 12, 13, 14]),
  );
  for (const stance of walk.stances) {
    const k: number = stance.index - 10;
    TestValidator.predicate(
      `stance ${k} window`,
      nclose(stance.start, k + 0.25, 1e-15) && nclose(stance.end, k + 0.85, 1e-15),
    );
    TestValidator.predicate(
      `stance ${k} plant leads the touchdown mount by v T_s / 2`,
      vclose(
        stance.position,
        { x: 0.2, y: 0, z: 0.3 + speed * (k + 0.25) + (speed * 0.6) / 2 },
        1e-12,
      ) && stance.heading === 0,
    );
  }

  // 2. Planted and swinging.
  const planted: IAutoMovieMotionStride.IFoot = walk.sample(0.5);
  TestValidator.predicate(
    "planted in stance 10 at 0.5 s",
    planted.planted &&
      walk.stances[planted.stance]!.index === 10 &&
      vclose(planted.position, walk.stances[1]!.position, 0),
  );
  const from: IAutoMovieMotionStride.IStance = walk.stances[1]!;
  const to: IAutoMovieMotionStride.IStance = walk.stances[2]!;
  for (const seconds of [0.9, 1.05, 1.2]) {
    const u: number = (seconds - 0.85) / 0.4;
    const share: number = 10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5;
    const foot: IAutoMovieMotionStride.IFoot = walk.sample(seconds);
    TestValidator.predicate(
      `swing at ${seconds} s`,
      !foot.planted &&
        nclose(foot.swing, u, 1e-12) &&
        vclose(
          foot.position,
          {
            x: 0.2,
            y: 0.08 * Math.sin(Math.PI * u),
            z: from.position.z + (to.position.z - from.position.z) * share,
          },
          1e-12,
        ),
    );
  }
  TestValidator.predicate(
    "the apex is the lift at mid-swing",
    nclose(walk.sample(1.05).position.y, 0.08, 1e-15),
  );
  TestValidator.predicate(
    "lift-off and touchdown are continuous",
    vclose(walk.sample(0.85 + 1e-9).position, from.position, 1e-6) &&
      vclose(walk.sample(1.25 - 1e-9).position, to.position, 1e-6),
  );
  TestValidator.predicate(
    "reads clamp to the window",
    JSON.stringify(walk.sample(-3)) === JSON.stringify(walk.sample(0)) &&
      JSON.stringify(walk.sample(9)) === JSON.stringify(walk.sample(4)),
  );

  // 3. A circular path on a sloped ground.
  const radius: number = 5;
  const rate: number = 0.3;
  function circle(seconds: number): IAutoMovieTransform {
    const heading: number = rate * seconds;
    return frame(
      radius - radius * Math.cos(heading),
      0,
      radius * Math.sin(heading),
      heading,
    );
  }
  const slope: IAutoMovieMotionGround = {
    height: (x: number, z: number): number => 0.1 * x + 0.05 * z,
  };
  const curved: IAutoMovieMotionStride.IPlan = planned({
    ...base,
    carrier: circle,
    ground: slope,
  });
  for (const stance of curved.stances) {
    const middle: number = (stance.start + stance.end) / 2;
    const heading: number = rate * middle;
    const c: number = Math.cos(heading);
    const s: number = Math.sin(heading);
    const x: number = radius - radius * c + c * 0.2 + s * 0.3;
    const z: number = radius * s - s * 0.2 + c * 0.3;
    TestValidator.predicate(
      `curved stance ${stance.index} plant`,
      vclose(stance.position, { x, y: 0.1 * x + 0.05 * z, z }, 1e-12) &&
        nclose(stance.heading, (heading * 180) / Math.PI, 1e-10),
    );
  }

  // 4. Mirror, translation and read order.
  const mirrored: IAutoMovieMotionStride.IPlan = planned({
    ...base,
    carrier: (seconds: number): IAutoMovieTransform => {
      const heading: number = -rate * seconds;
      return frame(
        -(radius - radius * Math.cos(-heading)),
        0,
        radius * Math.sin(-heading),
        heading,
      );
    },
    mount: { x: -0.2, y: 0.9, z: 0.3 },
  });
  const turned: IAutoMovieMotionStride.IPlan = planned({
    ...base,
    carrier: circle,
  });
  mirrored.stances.forEach(
    (stance: IAutoMovieMotionStride.IStance, i: number): void => {
      const other: IAutoMovieMotionStride.IStance = turned.stances[i]!;
      TestValidator.predicate(
        `mirrored stance ${stance.index}`,
        vclose(
          stance.position,
          { x: -other.position.x, y: other.position.y, z: other.position.z },
          1e-12,
        ) && nclose(stance.heading, -other.heading, 1e-12),
      );
    },
  );
  const moved: IAutoMovieMotionStride.IPlan = planned({
    ...base,
    carrier: (seconds: number): IAutoMovieTransform => {
      const placed: IAutoMovieTransform = circle(seconds);
      return {
        ...placed,
        translation: {
          x: placed.translation.x + 3,
          y: placed.translation.y + 0.5,
          z: placed.translation.z - 2,
        },
      };
    },
    ground: { height: (): number => 0.5 },
  });
  moved.stances.forEach(
    (stance: IAutoMovieMotionStride.IStance, i: number): void => {
      const other: IAutoMovieMotionStride.IStance = turned.stances[i]!;
      TestValidator.predicate(
        `translated stance ${stance.index}`,
        vclose(
          stance.position,
          {
            x: other.position.x + 3,
            y: other.position.y + 0.5,
            z: other.position.z - 2,
          },
          1e-12,
        ),
      );
    },
  );
  const seconds: number[] = Array.from(
    { length: 97 },
    (_: unknown, i: number): number => i / 24,
  );
  const sequential: string[] = seconds.map((t: number): string =>
    JSON.stringify(curved.sample(t)),
  );
  const shuffled: number[] = seconds
    .map((_: number, i: number): number => (i * 37) % seconds.length)
    .concat([5, 5, 0, 96]);
  TestValidator.predicate(
    "shuffled and repeated reads agree bitwise",
    shuffled.every(
      (i: number): boolean =>
        JSON.stringify(curved.sample(seconds[i]!)) === sequential[i],
    ),
  );

  // 5. A cycle that stops at 3.5 s leaves stance 13, touched down at 3.25 s,
  // planted for good, under the mount at the middle of 3.25 s to the window's
  // end, and starts no later stance.
  const stopped: IAutoMovieMotionStride.IPlan = planned({
    ...base,
    cycle: AutoMovieEngineMotionCycle.fromTime({
      name: "stride",
      start: -10,
      end: 3.5,
      frequency: 1,
    }),
  });
  const halted: IAutoMovieMotionStride.IStance =
    stopped.stances[stopped.stances.length - 1]!;
  TestValidator.predicate(
    "a stopped cycle keeps its last foot planted",
    halted.index === 13 &&
      halted.end === Infinity &&
      vclose(
        halted.position,
        { x: 0.2, y: 0, z: 0.3 + speed * ((3.25 + 4) / 2) },
        1e-12,
      ) &&
      stopped.sample(3.9).planted,
  );

  // 6. Refusals.
  for (const [name, props] of [
    ["a zero duty factor", { ...base, footfall: { ...footfall, duty: 0 } }],
    ["a unit duty factor", { ...base, footfall: { ...footfall, duty: 1 } }],
    [
      "a unit touchdown share",
      { ...base, footfall: { ...footfall, touchdown: 1 } },
    ],
    ["a negative lift", { ...base, lift: -0.1 }],
    ["a reversed window", { ...base, from: 2, to: 1 }],
  ] as const)
    TestValidator.predicate(
      `${name} is refused`,
      AutoMovieEngineMotionStride.plan(props).success === false,
    );
}

/*
 * A unit-scale frame at a position, turned by a heading about +Y, radians.
 */
function frame(
  x: number,
  y: number,
  z: number,
  heading: number,
): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation: { x: 0, y: Math.sin(heading / 2), z: 0, w: Math.cos(heading / 2) },
    scale: { x: 1, y: 1, z: 1 },
  };
}

/*
 * The plan of an admitted stride.
 */
function planned(
  props: IAutoMovieMotionStride.IProps,
): IAutoMovieMotionStride.IPlan {
  const result: IAutoMovieMotionStride.ISuccess | IAutoMovieMotionStride.IFailure =
    AutoMovieEngineMotionStride.plan(props);
  if (result.success === false) throw new Error(result.reason);
  return result.value;
}
