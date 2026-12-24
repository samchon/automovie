import {
  AutoMovieGeometryMath,
  AutoMovieGeometryBinary64Operations as Binary,
  AutoMovieGeometryGravity as Gravity,
} from "@automovie/geometry";
import type {
  AutoMovieSolverTermination,
  AutoMovieViolationKind,
  IAutoMovieBallisticSolution,
  IAutoMovieConstraintError,
  IAutoMovieResult,
  IAutoMovieSolverWitness,
  IAutoMovieVector3,
} from "@automovie/interface";

import { freeFallTime } from "./freeFallTime";

/**
 * Invert one level impact between a descending release and a rising arrival.
 * All heights refer to the sphere centre. Time is seconds to impact.
 * The sphere starts without spin. A lateral flight requires its contact pair.
 *
 * Normal bounce law: Drake a09e1934 `examples/bouncing_ball/bouncing_ball.h:106-130`
 * and `test/bouncing_ball_test.cc:159-220`.
 * Tangential sliding/rolling impulse law: pooltool b0d23067
 * `pooltool/physics/resolve/sphere_half_space_collision.py:26-61` and
 * `tests/physics/resolve/ball_table/test_frictional_inelastic.py:29-61`.
 * Clearing denominators yields a cubic on `(0, 1)` isolated via
 * `AutoMovieGeometryMath.polynomialUnitRoots` (closed-form cubic seeded
 * square-free Sturm isolation) and verified with exact binary64 signs.
 */
export function solveReboundFlight(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  level: number,
  duration: number,
  restitution: number,
  contact?: { friction: number; gyration: number },
): IAutoMovieResult<IAutoMovieBallisticSolution, IAutoMovieConstraintError, null> {
  const a: number = from.y - level;
  const b: number = to.y - level;
  const x: number = to.x - from.x;
  const z: number = to.z - from.z;
  const gap: number = Math.hypot(x, z);
  // Detect this operation's own arithmetic overflow.
  if (
    AutoMovieGeometryMath.overflowsBinary64(a) ||
    AutoMovieGeometryMath.overflowsBinary64(b) ||
    AutoMovieGeometryMath.overflowsBinary64(gap)
  )
    return reboundFailure(
      "range",
      "from",
      "representable rebound offsets",
      "The rebound endpoint offsets overflowed binary64.",
      "Reduce the endpoint separation relative to the bounce level.",
      { from, to, level },
      "nonfinite",
      { task: "reboundGeometry", measured: Math.max(Math.abs(a), Math.abs(b), gap), bound: Number.MAX_VALUE, unit: "m" },
    );
  if (a <= 0)
    return reboundFailure(
      "range",
      "from.y",
      `from.y > ${level}`,
      "The release height must lie strictly above the bounce plane.",
      "Raise from.y above the bounce level.",
      from.y,
      "invalidInput",
      { task: "reboundReleaseHeight", measured: a, bound: 0, unit: "m", signedSlack: a },
      { kind: "range", minimum: level, maximum: null, unit: "m" },
    );
  if (b <= 0)
    return reboundFailure(
      "range",
      "to.y",
      `to.y > ${level}`,
      "The arrival height must lie strictly above the bounce plane.",
      "Raise to.y above the bounce level.",
      to.y,
      "invalidInput",
      { task: "reboundArrivalHeight", measured: b, bound: 0, unit: "m", signedSlack: b },
      { kind: "range", minimum: level, maximum: null, unit: "m" },
    );
  if (duration <= 0)
    return reboundFailure(
      "range",
      "duration",
      "duration > 0",
      "The flight duration must be strictly positive.",
      "Provide a positive flight duration in seconds.",
      duration,
      "invalidInput",
      { task: "reboundDuration", measured: duration, bound: 0, unit: "s", signedSlack: duration },
      { kind: "range", minimum: 0, maximum: null, unit: "s" },
    );
  if (restitution <= 0 || restitution > 1)
    return reboundFailure(
      "range",
      "restitution",
      "0 < restitution <= 1",
      "Normal restitution must lie in (0, 1].",
      "Set restitution within (0, 1].",
      restitution,
      "invalidInput",
      {
        task: "reboundRestitution",
        measured: restitution,
        bound: 1,
        unit: "1",
        signedSlack: Math.min(restitution, 1 - restitution),
      },
      { kind: "range", minimum: 0, maximum: 1, unit: "1" },
    );
  if (gap > 0) {
    if (!contact)
      return reboundFailure(
        "type",
        "contact",
        "contact friction and gyration for lateral rebound",
        "A lateral rebound requires friction and gyration parameters.",
        "Supply a contact material with nonnegative friction and gyration in (0, 2/3].",
        null,
        "invalidInput",
        { task: "reboundContact", measured: gap, bound: 0, unit: "m", signedSlack: -gap },
      );
    if (contact.friction < 0)
      return reboundFailure(
        "range",
        "contact.friction",
        "contact.friction >= 0",
        "Tangential kinetic friction must be nonnegative.",
        "Set contact.friction >= 0.",
        contact.friction,
        "invalidInput",
        { task: "reboundFriction", measured: contact.friction, bound: 0, unit: "1", signedSlack: contact.friction },
        { kind: "range", minimum: 0, maximum: null, unit: "1" },
      );
    if (contact.gyration <= 0 || contact.gyration > 2 / 3)
      return reboundFailure(
        "range",
        "contact.gyration",
        "0 < contact.gyration <= 2/3",
        "Sphere gyration factor must lie in (0, 2/3].",
        "Set contact.gyration within (0, 2/3] (2/5 for a solid sphere, 2/3 for a hollow shell).",
        contact.gyration,
        "invalidInput",
        {
          task: "reboundGyration",
          measured: contact.gyration,
          bound: 2 / 3,
          unit: "1",
          signedSlack: Math.min(contact.gyration, 2 / 3 - contact.gyration),
        },
        { kind: "range", minimum: 0, maximum: 2 / 3, unit: "1" },
      );
  }

  const g: number = Gravity.STANDARD;
  const fallA: number = freeFallTime(a);
  const fallB: number = freeFallTime(b);
  const maxDuration: number = fallA + fallB;
  let lo: number = Math.max(0, duration - fallB);
  let hi: number = Math.min(duration, fallA);

  // With t before impact and u = duration - t after it, e(a/t + gt/2) decreases
  // and b/u + gu/2 increases on [lo, hi]. Clear both denominators to certify
  // the exact sign even at zero elapsed time.
  function sign(t: number): -1 | 0 | 1 | undefined {
    const u: number = duration - t;
    return Binary.binary64SumProductsSign([
      [restitution, a, u],
      [restitution, g / 2, t, t, u],
      [-b, t],
      [-g / 2, u, u, t],
    ]);
  }
  if (lo > hi || sign(lo) === -1 || sign(hi) === 1)
    return reboundFailure(
      "physics",
      "duration",
      `duration <= ${maxDuration} with matching bounce speeds`,
      "No descending release and ascending arrival satisfy the bounce duration and heights.",
      "Adjust duration, release height, arrival height or restitution so a one-bounce bracket exists.",
      duration,
      "infeasible",
      {
        task: "reboundBracket",
        measured: duration,
        bound: maxDuration,
        unit: "s",
        signedSlack: maxDuration - duration,
      },
      { kind: "range", minimum: 0, maximum: maxDuration, unit: "s" },
    );

  // Normalize s = t / duration in (0, 1) with H = (g / 2) * duration^2:
  // Q(s) = e*a - (e*a + b + H)*s + (e + 2)*H*s^2 - (e + 1)*H*s^3 = 0.
  const h: number = (g / 2) * duration * duration;
  const c0: number = restitution * a;
  const c1: number = -(c0 + b + h);
  const c2: number = (restitution + 2) * h;
  const c3: number = -(restitution + 1) * h;
  let time: number | undefined;
  if (
    !AutoMovieGeometryMath.overflowsBinary64(h) &&
    !AutoMovieGeometryMath.overflowsBinary64(c0) &&
    !AutoMovieGeometryMath.overflowsBinary64(c1) &&
    !AutoMovieGeometryMath.overflowsBinary64(c2) &&
    !AutoMovieGeometryMath.overflowsBinary64(c3)
  ) {
    const roots: readonly number[] = AutoMovieGeometryMath.polynomialUnitRoots([
      c0,
      c1,
      c2,
      c3,
    ]);
    for (const s of roots) {
      const candidate: number = s * duration;
      if (candidate >= lo && candidate <= hi) {
        const s0 = sign(candidate);
        if (s0 === 0) {
          time = candidate;
          break;
        }
        // Tighten the Sturm-isolated root to adjacent representable doubles
        // under the exact sign predicate.
        let left: number = s0 === 1 ? candidate : lo;
        let right: number = s0 === -1 ? candidate : hi;
        if (s0 === 1) {
          const stepUp: number = AutoMovieGeometryMath.adjacentFloat64(
            candidate,
            true,
          );
          if (stepUp <= hi && sign(stepUp) === -1) right = stepUp;
        } else if (s0 === -1) {
          const stepDown: number = AutoMovieGeometryMath.adjacentFloat64(
            candidate,
            false,
          );
          if (stepDown >= lo && sign(stepDown) === 1) left = stepDown;
        }
        lo = left;
        hi = right;
        break;
      }
    }
  }
  if (time === undefined) {
    while (lo < hi) {
      const mid: number = lo + (hi - lo) / 2;
      if (mid === lo || mid === hi) break;
      const s = sign(mid);
      if (s === 0) {
        lo = mid;
        hi = mid;
        break;
      }
      if (s === 1) lo = mid;
      else hi = mid;
    }
    time = hi === duration ? lo : hi;
  }

  if (time <= 0 || time >= duration)
    return reboundFailure(
      "range",
      "duration",
      "a representable interior impact time in (0, duration)",
      "The bracket is valid but binary64 precision cannot represent a strictly interior impact time.",
      "Increase the flight duration above the binary64 precision floor.",
      duration,
      "exhausted",
      { task: "reboundRootPrecision", measured: hi - lo, bound: duration, unit: "s" },
    );

  const y: number = (g / 2) * time - a / time;
  // Detect this operation's own arithmetic overflow.
  if (AutoMovieGeometryMath.overflowsBinary64(y))
    return reboundFailure(
      "range",
      "velocity.y",
      "representable vertical launch speed",
      "The vertical launch velocity overflowed binary64.",
      "Increase duration or reduce release height.",
      y,
      "nonfinite",
      { task: "reboundVerticalVelocity", measured: y, bound: Number.MAX_VALUE, unit: "m/s" },
    );

  if (gap === 0)
    return { success: true, value: { time, velocity: { x: 0, y, z: 0 } } };

  // Invert the lesser of the sliding impulse and the impulse to roll.
  const rest: number = duration - time;
  const slip: number = contact!.friction * (1 + restitution) * (g * time - y);
  const roll: number = gap / (time + rest / (1 + contact!.gyration));
  const speed: number = Math.min(roll, (gap + slip * rest) / duration);
  // Detect this operation's own arithmetic overflow.
  if (speed <= 0 || AutoMovieGeometryMath.overflowsBinary64(speed))
    return reboundFailure(
      "range",
      "velocity",
      "representable positive horizontal launch speed",
      "The tangential launch velocity overflowed binary64 or collapsed.",
      "Check the horizontal separation, duration and contact friction.",
      speed,
      "nonfinite",
      { task: "reboundHorizontalSpeed", measured: speed, bound: Number.MAX_VALUE, unit: "m/s" },
    );
  return {
    success: true,
    value: { time, velocity: { x: (x / gap) * speed, y, z: (z / gap) * speed } },
  };
}

function reboundFailure(
  kind: AutoMovieViolationKind,
  path: string,
  expected: string,
  reason: string,
  fix: string,
  value: unknown,
  cause: Extract<
    AutoMovieSolverTermination,
    "invalidInput" | "infeasible" | "exhausted" | "nonfinite"
  >,
  witness: IAutoMovieSolverWitness,
  feasible?: IAutoMovieConstraintError["feasible"],
): IAutoMovieResult.IFailure<null, IAutoMovieConstraintError> {
  return {
    success: false,
    value: null,
    errors: [
      {
        domain: "constraint",
        kind,
        severity: "error",
        path,
        expected,
        reason,
        fix,
        value,
        cause,
        termination: cause,
        solverWitness: witness,
        ...(feasible !== undefined ? { feasible } : {}),
      },
    ],
  };
}
