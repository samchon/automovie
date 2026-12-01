import {
  AutoMovieEngineMotionAttitude,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";

/**
 * `AutoMovieEngineMotionAttitude` banks a body by its acceleration, slews it
 * between two attitudes and caps joints' turning speeds.
 *
 * Scenarios:
 *
 * 1. At rest facing +Z a body stands level: identity, no tilt, no bank, load 1.
 * 2. A level left turn at 20 m/s on a curvature of 1/50, facing +Z under a
 *    gravity of 10, accelerates 8 toward +X and banks `atan(0.8)` to the left
 *    with a load of `sqrt(1.64)`.
 * 3. A drone accelerating 10 level under a gravity of 10 tilts 45 degrees with
 *    its up axis along (0, 1, 1), its nose pitched down.
 * 4. Free fall refuses as `freefall`, and a nose along the force as `forward`.
 * 5. A slew of 90 degrees about +Y starts and ends at rest at its attitudes,
 *    is half way at mid-time, and reads its turning speed as the rotation's
 *    central difference.
 * 6. A slew given the far quaternion sign still takes the shorter way, and one
 *    between equal attitudes ends where it begins.
 * 7. Two joints asked to jump 90 degrees at 1 s, capped at 90 and 45 degrees
 *    per second to 2 s: the first arrives as the window ends, the second has
 *    half left, and neither turns faster than its cap.
 * 8. Outside its window the limit reads the asked rotations.
 */
export function test_engine_motion_attitude(): void {
  const gravity: IAutoMovieVector3 = { x: 0, y: -10, z: 0 };
  const forward: IAutoMovieVector3 = { x: 0, y: 0, z: 3 };
  function coordinated(
    acceleration: IAutoMovieVector3,
  ): AutoMovieEngineMotionAttitude.ICoordinatedResult {
    const result: ReturnType<typeof AutoMovieEngineMotionAttitude.coordinated> =
      AutoMovieEngineMotionAttitude.coordinated({
        acceleration,
        forward,
        gravity,
      });
    if (!result.success) throw new Error(result.fix);
    return result.value;
  }

  // 1.
  const level: AutoMovieEngineMotionAttitude.ICoordinatedResult = coordinated({
    x: 0,
    y: 0,
    z: 0,
  });
  TestValidator.predicate(
    "a resting body stands level",
    qclose(level.rotation, AutoMovieEngineQuaternion.identity(), 1e-12) &&
      nclose(level.tilt, 0, 1e-9) &&
      nclose(level.bank, 0, 1e-9) &&
      nclose(level.load, 1, 1e-12),
  );

  // 2.
  const turn: AutoMovieEngineMotionAttitude.ICoordinatedResult = coordinated({
    x: (20 * 20) / 50,
    y: 0,
    z: 0,
  });
  const bank: number = (Math.atan(0.8) * 180) / Math.PI;
  TestValidator.predicate(
    "a level turn banks by its curvature",
    nclose(turn.bank, bank, 1e-9) &&
      nclose(turn.tilt, bank, 1e-9) &&
      nclose(turn.load, Math.sqrt(1.64), 1e-12),
  );

  // 3.
  const dash: AutoMovieEngineMotionAttitude.ICoordinatedResult = coordinated({
    x: 0,
    y: 0,
    z: 10,
  });
  TestValidator.predicate(
    "a level acceleration tilts the body forward",
    nclose(dash.tilt, 45, 1e-9) &&
      nclose(dash.bank, 0, 1e-9) &&
      vclose(
        AutoMovieEngineQuaternion.rotateVector(dash.rotation, {
          x: 0,
          y: 1,
          z: 0,
        }),
        { x: 0, y: Math.SQRT1_2, z: Math.SQRT1_2 },
        1e-12,
      ),
  );

  // 4.
  const falling: ReturnType<typeof AutoMovieEngineMotionAttitude.coordinated> =
    AutoMovieEngineMotionAttitude.coordinated({
      acceleration: gravity,
      forward,
      gravity,
    });
  TestValidator.predicate(
    "free fall sets no attitude",
    !falling.success &&
      falling.type === "freefall" &&
      falling.axis === "acceleration",
  );
  const upward: ReturnType<typeof AutoMovieEngineMotionAttitude.coordinated> =
    AutoMovieEngineMotionAttitude.coordinated({
      acceleration: { x: 0, y: 0, z: 0 },
      forward: { x: 0, y: 2, z: 0 },
    });
  TestValidator.predicate(
    "a nose along the force is refused",
    !upward.success && upward.type === "forward" && upward.axis === "forward",
  );

  // 5.
  const to: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
    { x: 0, y: 1, z: 0 },
    90,
  );
  const limits = { start: 2, rate: 60, acceleration: 120, jerk: 600 };
  const slew: AutoMovieEngineMotionAttitude.ISlewPlan =
    AutoMovieEngineMotionAttitude.slew({
      from: AutoMovieEngineQuaternion.identity(),
      to,
      ...limits,
    });
  const middle: number = (slew.from + slew.to) / 2;
  TestValidator.predicate(
    "a slew joins its attitudes at rest",
    slew.from === 2 &&
      nclose(slew.angle, 90, 1e-9) &&
      qclose(
        slew.at(1).rotation,
        AutoMovieEngineQuaternion.identity(),
        1e-12,
      ) &&
      qclose(slew.at(slew.to + 1).rotation, to, 1e-12) &&
      vclose(slew.at(slew.to).angularVelocity, { x: 0, y: 0, z: 0 }, 1e-12) &&
      qclose(
        slew.at(middle).rotation,
        AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, 45),
        1e-12,
      ),
  );
  for (const seconds of [2.1, 2.4, middle, slew.to - 0.2]) {
    const step: number = 1e-5;
    const turned: number =
      AutoMovieEngineQuaternion.angle(
        slew.at(seconds - step).rotation,
        slew.at(seconds + step).rotation,
      ) /
      (2 * step);
    TestValidator.predicate(
      "a slew's turning speed is its rotation's rate",
      vclose(
        slew.at(seconds).angularVelocity,
        { x: 0, y: turned, z: 0 },
        1e-4,
      ),
    );
  }

  // 6.
  const far: AutoMovieEngineMotionAttitude.ISlewPlan =
    AutoMovieEngineMotionAttitude.slew({
      from: AutoMovieEngineQuaternion.identity(),
      to: { x: -to.x, y: -to.y, z: -to.z, w: -to.w },
      ...limits,
    });
  TestValidator.predicate(
    "the shorter way is taken",
    nclose(far.angle, 90, 1e-9) && far.at(middle).angularVelocity.y > 0,
  );
  const still: AutoMovieEngineMotionAttitude.ISlewPlan =
    AutoMovieEngineMotionAttitude.slew({ from: to, to, ...limits });
  TestValidator.predicate(
    "a slew of no angle ends where it begins",
    still.to === 2 && qclose(still.at(3).rotation, to, 1e-12),
  );

  // 7.
  function asked(seconds: number): IAutoMovieQuaternion[] {
    const rotation: IAutoMovieQuaternion =
      seconds <= 1 ? AutoMovieEngineQuaternion.identity() : to;
    return [rotation, rotation];
  }
  const limited: AutoMovieEngineMotionAttitude.ILimited =
    AutoMovieEngineMotionAttitude.limit({
      rotations: asked,
      speeds: [90, 45],
      from: 1,
      to: 2,
    });
  TestValidator.predicate(
    "each joint's lag and what remains are reported",
    nclose(limited.remaining[0]!, 0, 1e-6) &&
      nclose(limited.remaining[1]!, 45, 1e-6) &&
      nclose(limited.lag[0]!, 90 - 90 / 240, 1e-6) &&
      nclose(limited.lag[1]!, 90 - 45 / 240, 1e-6),
  );
  TestValidator.predicate(
    "the joints stand where their caps take them",
    qclose(
      limited.at(1.5)[0]!,
      AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, 45),
      1e-12,
    ) &&
      qclose(
        limited.at(1.5)[1]!,
        AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, 22.5),
        1e-12,
      ),
  );
  for (let k: number = 0; k < 100; ++k) {
    const from: IAutoMovieQuaternion[] = limited.at(1 + k / 100);
    const next: IAutoMovieQuaternion[] = limited.at(1 + (k + 1) / 100);
    TestValidator.predicate(
      "no joint turns faster than its cap",
      [90, 45].every(
        (cap: number, joint: number): boolean =>
          AutoMovieEngineQuaternion.angle(from[joint]!, next[joint]!) <=
          ((cap * Math.PI) / 180) * 0.01 + 1e-7,
      ),
    );
  }

  // 8.
  TestValidator.predicate(
    "outside the window the asked rotations are read",
    qclose(
      limited.at(0.5)[0]!,
      AutoMovieEngineQuaternion.identity(),
      1e-12,
    ) && qclose(limited.at(2.5)[1]!, to, 1e-12),
  );
}
