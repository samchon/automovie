import { AutoMovieEngineAir } from "@automovie/engine";
import type {
  IAutoMovieBallisticSolution,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { PhysicalTolerance } from "../../internal/PhysicalTolerance";
import { nclose, vclose } from "../../internal/predicates";

/** Earth's gravity, metres per second squared. */
const GRAVITY: IAutoMovieVector3 = { x: 0, y: -9.81, z: 0 };

/** No gravity. */
const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** How far a forward flight may miss its target, metres. */
const LANDING: number = 1e-3;

/** How far a hit time may miss its hand-computed root, seconds. */
const ROOT: number = 1e-4;

/** Whether the solved flight is on its target at its hit time. */
function landsOn(
  origin: IAutoMovieVector3,
  launch: IAutoMovieBallisticSolution,
  target: IAutoMovieVector3,
  gravity: IAutoMovieVector3 = GRAVITY,
  bound: number = LANDING,
): boolean {
  return vclose(
    AutoMovieEngineAir.prepareProjectile({
      origin,
      velocity: launch.velocity,
      gravity,
    })(launch.time).position,
    target,
    bound,
  );
}

/**
 * `prepareSolveBallisticLaunch` solves a fixed-speed launch onto a target: the
 * velocity and hit time whose constant-acceleration flight lands there, the
 * lower `direct` arc or the lobbed `high` one, and null where the speed cannot
 * reach.
 *
 * Scenarios, every flight re-run onto its target from its prepared reader:
 *
 * 1. From (0, 1, 0) at speed 14 onto the level (8, 1, 3): the direct arc lands at
 *    speed 14 within 1e-6, the high arc lands later; a raised (6, 4.5, -2) and
 *    a lowered (6, -1.5, -2) target land.
 * 2. With no gravity the shot is the straight sightline; a target on the origin or
 *    a zero speed is null; a level target 100 m off at speed 8 is null.
 * 3. Straight overhead 10 m at speed 20, `disc = 400 - 2 g 10`: the direct arc
 *    fires straight up and hits at the rising root `(20 - sqrt(disc)) / g =
 *    0.5835 s`, the high arc at the falling root `(20 + sqrt(disc)) / g =
 *    3.4940 s`; 6 m overhead at speed 10, beyond `s^2 / 2g = 5.097` m, is null
 *    for both.
 * 4. Straight below 20 m at speed 20, `disc = 400 + 2 g 20`: the direct arc fires
 *    straight down and hits at `(sqrt(disc) - 20) / g = 0.8307 s`, the high arc
 *    fires up and falls past at `(20 + sqrt(disc)) / g = 4.9082 s`; 4 m below
 *    at speed 6 the direct drop hits at `(sqrt(36 + 2 g 4) - 6) / g = 0.4791
 *    s`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Documents direct and high fixed-speed arcs, vertical special cases, zero gravity and unreachable targets.
 * @evidence contracts/development/testing.md#behavioral-verification Solves level, elevated, below and vertical launch fixtures and checks the resulting positions by reading their flights.
 * @evidence contracts/development/testing.md#independent-expectations Vertical time roots from v² ± 2gh distinguish rising, falling and straight-down hits. The speed-limited apex and unchanged no-gravity sightline define admission.
 */
export function test_engine_physics_solve_ballistic_launch(): void {
  // 1. A general target.
  const raised: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const level: IAutoMovieVector3 = { x: 8, y: 1, z: 3 };
  const directAt = AutoMovieEngineAir.prepareSolveBallisticLaunch(
    raised,
    14,
    GRAVITY,
  );
  const direct: IAutoMovieBallisticSolution = directAt(level)!;
  const high = AutoMovieEngineAir.prepareSolveBallisticLaunch(
    raised,
    14,
    GRAVITY,
    "high",
  )(level)!;
  const up: IAutoMovieVector3 = { x: 6, y: 4.5, z: -2 };
  const down: IAutoMovieVector3 = { x: 6, y: -1.5, z: -2 };
  TestValidator.predicate(
    "a general target",
    landsOn(raised, direct, level) &&
      nclose(
        Math.hypot(direct.velocity.x, direct.velocity.y, direct.velocity.z),
        14,
        PhysicalTolerance.CONVERGED,
      ) &&
      landsOn(raised, high, level) &&
      high.time > direct.time &&
      landsOn(raised, directAt(up)!, up) &&
      landsOn(raised, directAt(down)!, down),
  );

  // 2. No gravity, and the unreachable.
  const sightline: IAutoMovieVector3 = { x: 5, y: 1, z: 5 };
  const straightAt = AutoMovieEngineAir.prepareSolveBallisticLaunch(
    raised,
    10,
    NONE,
  );
  TestValidator.predicate(
    "the sightline",
    landsOn(
      raised,
      straightAt(sightline)!,
      sightline,
      NONE,
      PhysicalTolerance.CONVERGED,
    ),
  );
  TestValidator.equals(
    "unreachable",
    [
      straightAt(raised),
      AutoMovieEngineAir.prepareSolveBallisticLaunch(raised, 0, NONE)(sightline),
      AutoMovieEngineAir.prepareSolveBallisticLaunch(raised, 8, GRAVITY)({
        x: 100,
        y: 1,
        z: 0,
      }),
    ],
    [null, null, null],
  );

  // 3. Straight overhead.
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const verticalDirect = AutoMovieEngineAir.prepareSolveBallisticLaunch(
    origin,
    20,
    GRAVITY,
  );
  const verticalHigh = AutoMovieEngineAir.prepareSolveBallisticLaunch(
    origin,
    20,
    GRAVITY,
    "high",
  );
  const overhead: IAutoMovieVector3 = { x: 0, y: 10, z: 0 };
  const above: number = Math.sqrt(400 - 2 * 9.81 * 10);
  const rising: IAutoMovieBallisticSolution = verticalDirect(overhead)!;
  const falling: IAutoMovieBallisticSolution = verticalHigh(overhead)!;
  TestValidator.predicate(
    "straight overhead",
    vclose(
      rising.velocity,
      { x: 0, y: 20, z: 0 },
      PhysicalTolerance.ACCUMULATED,
    ) &&
      nclose(rising.time, (20 - above) / 9.81, ROOT) &&
      vclose(
        falling.velocity,
        { x: 0, y: 20, z: 0 },
        PhysicalTolerance.ACCUMULATED,
      ) &&
      nclose(falling.time, (20 + above) / 9.81, ROOT) &&
      landsOn(origin, rising, overhead) &&
      landsOn(origin, falling, overhead),
  );
  const unreachable: IAutoMovieVector3 = { x: 0, y: 6, z: 0 };
  TestValidator.equals(
    "beyond the apex",
    [
      AutoMovieEngineAir.prepareSolveBallisticLaunch(origin, 10, GRAVITY)(
        unreachable,
      ),
      AutoMovieEngineAir.prepareSolveBallisticLaunch(
        origin,
        10,
        GRAVITY,
        "high",
      )(unreachable),
    ],
    [null, null],
  );

  // 4. Straight below.
  const below: IAutoMovieVector3 = { x: 0, y: -20, z: 0 };
  const deep: number = Math.sqrt(400 + 2 * 9.81 * 20);
  const drop: IAutoMovieBallisticSolution = verticalDirect(below)!;
  const lob: IAutoMovieBallisticSolution = verticalHigh(below)!;
  const pit: IAutoMovieVector3 = { x: 0, y: -4, z: 0 };
  const short = AutoMovieEngineAir.prepareSolveBallisticLaunch(
    origin,
    6,
    GRAVITY,
  )(pit)!;
  TestValidator.predicate(
    "straight below",
    vclose(
      drop.velocity,
      { x: 0, y: -20, z: 0 },
      PhysicalTolerance.ACCUMULATED,
    ) &&
      nclose(drop.time, (deep - 20) / 9.81, ROOT) &&
      vclose(
        lob.velocity,
        { x: 0, y: 20, z: 0 },
        PhysicalTolerance.ACCUMULATED,
      ) &&
      nclose(lob.time, (20 + deep) / 9.81, ROOT) &&
      landsOn(origin, drop, below) &&
      landsOn(origin, lob, below) &&
      vclose(
        short.velocity,
        { x: 0, y: -6, z: 0 },
        PhysicalTolerance.ACCUMULATED,
      ) &&
      nclose(short.time, (Math.sqrt(36 + 2 * 9.81 * 4) - 6) / 9.81, ROOT) &&
      landsOn(origin, short, pit),
  );
}
