import {
  AutoMovieEngineGravity,
  AutoMovieEngineMotionTrajectory,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanForceExchange,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieMotionHumanSustainedForce,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanForceExchange } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanForceExchange";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { nclose } from "../../internal/nclose";

/** A 0.2 m square base on the floor about the origin. */
const SQUARE: readonly IAutoMovieVector3[] = [
  { x: -0.1, y: 0, z: -0.1 },
  { x: 0.1, y: 0, z: -0.1 },
  { x: 0.1, y: 0, z: 0.1 },
  { x: -0.1, y: 0, z: 0.1 },
];

/** The engine's trajectory step, seconds. */
const STEP: number =
  AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep();

/**
 * The release's bracket, seconds: the swing bisects for the release to the
 * step's square and returns the bracket's end past it, so the read release lies
 * at most this long after the true one.
 */
const BRACKET: number = STEP ** 2;

/**
 * The swing's stiffness `M g r / (I_c + M r²)` for 70 kg, 10 kg m², 1 m, g =
 * 10.
 */
const K: number = (70 * 10 * 1) / (10 + 70);

/**
 * The fixed-step classical Runge-Kutta method's global error over the swing,
 * radians: fourth order, `O((ω h)⁴)` at the rate scale `ω = sqrt(K)` (Hairer,
 * Nørsett and Wanner, Solving Ordinary Differential Equations I, 2nd ed., 1993,
 * §II.3).
 */
const RK4: number = (Math.sqrt(K) * STEP) ** 4;

/**
 * The force exchange's owner computes the pull, the break, the resistance and
 * the throw's swing by the inverted pendulum and rigid-body laws it states,
 * refuses a breaking pull it cannot define, and gives the same result to the
 * same props.
 *
 * Scenarios:
 *
 * 1. A 63 N pull on a 70 kg pendulum of eigenfrequency 3/s: one second in, the
 *    offset is `0.1 (cosh 3 - 1)` m, the speed `0.3 sinh 3` m/s and the
 *    extrapolated offset `0.1 (e³ - 1)` m. The prepared pendulum's `offset` and
 *    `sample` agree with `drawn` to the bit, and a negative second reads rest.
 * 2. Over instants 0.2 to 2 s and edges 0.05 to 0.15 m, the breaking pull and the
 *    breaking instant are inverses, and the extrapolated centre drawn by the
 *    breaking pull reaches the edge exactly at the instant. A pull of zero
 *    never breaks the base.
 * 3. A breaking pull with a mass, a frequency, an edge or an instant of zero or
 *    less is refused on that axis, with the open range above zero in its unit
 *    and a one-sentence fix.
 * 4. The square base extends 0.1 m along an axis and `0.1 √2` m along its
 *    diagonal; a centre outside it, and a base of two points, extend zero.
 * 5. A resisting partner shifts its centre of pressure `F h / (M g)`: 1/7 m for
 *    100 N at 1 m on 70 kg at g = 10, null past a 0.1 m edge; standard gravity
 *    when none is given.
 * 6. A torque-free swing from 0.2 rad at 0.5 rad/s releases at `π / 2` with the
 *    rate energy conservation gives, `sqrt(0.25 + 2 K cos 0.2)`; a swing driven
 *    by 40 N m to the release gains the torque's work, `sqrt(0.25 + 2 K cos
 *    0.2
 *
 *    - 2 (40 / 80)(π / 2 - 0.2))`. Readings hold at the release, and a swing falling
 *         back with no drive stalls (null).
 * 7. A 100 N pull over two grip sites is two 50 N sustained records over the
 *    window; no site gives no record.
 * 8. The same props give the same swing release and the same records twice.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name each closed form, its inputs and the expected values.
 * @evidence contracts/development/testing.md#behavioral-verification Calls each owner member with authored props and reads its result or refusal.
 * @evidence contracts/development/testing.md#independent-expectations Expected values are the cosh and sinh closed forms, the logarithmic inverse, square geometry, static moment balance and the work-energy theorem for a pendulum, each computed here by hand.
 */
export function test_motions_authoring_force_exchange(): void {
  // 1. The pendulum's closed form.
  const offset: number = 0.1 * (Math.cosh(3) - 1);
  const speed: number = 0.3 * Math.sinh(3);
  const drawn: IAutoMovieMotionHumanForceExchange.IDrawnResult =
    AutoMovieMotionHumanForceExchange.drawn({
      mass: 70,
      frequency: 3,
      force: 63,
      seconds: 1,
    });
  const pendulum: IAutoMovieMotionHumanForceExchange.IPendulum =
    AutoMovieMotionHumanForceExchange.pendulum({
      mass: 70,
      frequency: 3,
      force: 63,
    });
  TestValidator.predicate(
    "the pendulum's closed form",
    nclose(drawn.offset, offset, 1e-12) &&
      nclose(drawn.speed, speed, 1e-12) &&
      nclose(drawn.extrapolated, 0.1 * Math.expm1(3), 1e-12),
  );
  TestValidator.equals(
    "the prepared pendulum agrees with the one-shot reading",
    [pendulum.offset(1), pendulum.sample(1)],
    [drawn.offset, drawn],
  );
  TestValidator.equals("a negative second reads rest", pendulum.sample(-1), {
    offset: 0,
    speed: 0,
    extrapolated: 0,
  });

  // 2. The breaking pull and its instant.
  const inverse: boolean[] = [];
  for (const seconds of [0.2, 0.5, 1, 2])
    for (const edge of [0.05, 0.1, 0.15]) {
      const force: number = AutoMovieMotionHumanForceExchange.breaking({
        mass: 70,
        frequency: 3,
        edge,
        seconds,
      });
      inverse.push(
        nclose(
          force,
          (edge * 70 * 9) / Math.expm1(3 * seconds),
          1e-9 * force,
        ) &&
          nclose(
            AutoMovieMotionHumanForceExchange.broken({
              mass: 70,
              frequency: 3,
              edge,
              force,
            }),
            seconds,
            1e-12,
          ) &&
          nclose(
            AutoMovieMotionHumanForceExchange.drawn({
              mass: 70,
              frequency: 3,
              force,
              seconds,
            }).extrapolated,
            edge,
            1e-12,
          ),
      );
    }
  TestValidator.predicate(
    "the breaking pull and instant are inverses, and the centre meets the edge",
    inverse.every((ok: boolean): boolean => ok) &&
      AutoMovieMotionHumanForceExchange.broken({
        mass: 70,
        frequency: 3,
        edge: 0.1,
        force: 0,
      }) === Number.POSITIVE_INFINITY,
  );

  // 3. Refusals.
  const valid: IAutoMovieMotionHumanForceExchange.IBreakingProps = {
    mass: 70,
    frequency: 3,
    edge: 0.1,
    seconds: 1,
  };
  const units: Readonly<
    Record<keyof IAutoMovieMotionHumanForceExchange.IBreakingProps, string>
  > = { mass: "kg", frequency: "1/s", edge: "m", seconds: "s" };
  for (const axis of ["mass", "frequency", "edge", "seconds"] as const)
    for (const value of [0, -1]) {
      const found: IAutoMovieMotionHumanRefusal | null = refusal(() =>
        AutoMovieMotionHumanForceExchange.breaking({ ...valid, [axis]: value }),
      );
      TestValidator.predicate(
        `a breaking pull with ${axis} ${value} is refused on ${axis}`,
        found !== null &&
          found.kind === "parameter" &&
          found.axis === axis &&
          found.value === value &&
          JSON.stringify(found.feasible) ===
            JSON.stringify({
              kind: "range",
              minimum: 0,
              maximum: null,
              unit: units[axis],
              open: "minimum",
            }) &&
          found.fix.length > 0 &&
          !found.fix.includes(". "),
      );
    }

  // 4. The base's edge.
  function edge(
    centre: IAutoMovieVector3,
    direction: IAutoMovieVector3,
    support: readonly IAutoMovieVector3[] = SQUARE,
  ): number {
    return AutoMovieMotionHumanForceExchange.edge({
      centre,
      direction,
      support,
    });
  }
  TestValidator.predicate(
    "the hull's extent along a direction",
    nclose(edge({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }), 0.1, 1e-12) &&
      nclose(
        edge({ x: 0, y: 1, z: 0 }, { x: Math.SQRT1_2, y: 0, z: Math.SQRT1_2 }),
        0.1 * Math.SQRT2,
        1e-12,
      ) &&
      edge({ x: 0.2, y: 1, z: 0 }, { x: 1, y: 0, z: 0 }) === 0 &&
      edge({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, SQUARE.slice(0, 2)) ===
        0,
  );

  // 5. Resistance.
  function resisted(edge: number, gravity?: number): number | null {
    return AutoMovieMotionHumanForceExchange.resisted({
      mass: 70,
      force: 100,
      height: 1,
      edge,
      ...(gravity === undefined ? {} : { gravity }),
    });
  }
  TestValidator.predicate(
    "the moment balance's shift",
    nclose(resisted(0.2, 10)!, 1 / 7, 1e-12) &&
      resisted(0.1, 10) === null &&
      nclose(
        resisted(0.2)!,
        100 / (70 * AutoMovieEngineGravity.STANDARD),
        1e-12,
      ),
  );

  // 6. The swing.
  function within(value: number, expected: number, slack: number): boolean {
    return value >= expected - slack && value <= expected + slack;
  }
  const free: IAutoMovieMotionHumanForceExchange.ISwing | null =
    AutoMovieMotionHumanForceExchange.swing({
      mass: 70,
      inertia: 10,
      radius: 1,
      angle: 0.2,
      rate: 0.5,
      gravity: 10,
    });
  const freeRate: number = Math.sqrt(0.25 + 2 * K * Math.cos(0.2));
  TestValidator.predicate(
    "the conserved swing to its release",
    free !== null &&
      nclose(free.angle(0), 0.2, 1e-12) &&
      within(free.angle(free.release), Math.PI / 2, freeRate * BRACKET + RK4) &&
      within(
        free.rate(free.release),
        freeRate,
        K * BRACKET + Math.sqrt(K) * RK4,
      ) &&
      free.angle(free.release + 1) === free.angle(free.release) &&
      free.rate(free.release + 1) === free.rate(free.release),
  );
  const driven: IAutoMovieMotionHumanForceExchange.ISwing | null =
    AutoMovieMotionHumanForceExchange.swing({
      mass: 70,
      inertia: 10,
      radius: 1,
      angle: 0.2,
      rate: 0.5,
      torque: 40,
      until: 10,
      gravity: 10,
    });
  const drivenRate: number = Math.sqrt(
    0.25 + 2 * K * Math.cos(0.2) + 2 * (40 / 80) * (Math.PI / 2 - 0.2),
  );
  TestValidator.predicate(
    "the driven swing gains the torque's work",
    driven !== null &&
      driven.release < free!.release &&
      within(
        driven.rate(driven.release),
        drivenRate,
        (K + 0.5) * BRACKET + Math.sqrt(K) * RK4,
      ),
  );
  TestValidator.equals(
    "a swing falling back with no drive stalls",
    AutoMovieMotionHumanForceExchange.swing({
      mass: 70,
      inertia: 10,
      radius: 1,
      angle: -0.5,
      rate: 0.1,
      gravity: 10,
    }),
    null,
  );

  // 7. The sustained records.
  const pull: IAutoMovieMotionHumanForceExchange.ISustainedProps = {
    subject: "uke",
    sites: ["sternum", { bone: "leftLowerArm", point: { x: 0, y: 0, z: 0 } }],
    direction: { x: 1, y: 0, z: 0 },
    force: 100,
    from: 1,
    to: 2,
  };
  TestValidator.equals(
    "an equal share per grip",
    AutoMovieMotionHumanForceExchange.sustained(pull),
    [
      {
        kind: "sustained",
        subject: "uke",
        at: { type: "region", region: "sternum" },
        from: 1,
        to: 2,
        force: { type: "constant", value: { x: 50, y: 0, z: 0 } },
      },
      {
        kind: "sustained",
        subject: "uke",
        at: { type: "bone", bone: "leftLowerArm", point: { x: 0, y: 0, z: 0 } },
        from: 1,
        to: 2,
        force: { type: "constant", value: { x: 50, y: 0, z: 0 } },
      },
    ] satisfies IAutoMovieMotionHumanSustainedForce[],
  );
  TestValidator.equals(
    "no site gives no record",
    AutoMovieMotionHumanForceExchange.sustained({ ...pull, sites: [] }),
    [],
  );

  // 8. Determinism.
  TestValidator.equals(
    "the same props give the same results",
    [
      AutoMovieMotionHumanForceExchange.swing({
        mass: 70,
        inertia: 10,
        radius: 1,
        angle: 0.2,
        rate: 0.5,
        gravity: 10,
      })!.release,
      AutoMovieMotionHumanForceExchange.sustained(pull),
    ],
    [free!.release, AutoMovieMotionHumanForceExchange.sustained(pull)],
  );
}

/*
 * The refusal a call throws, or null when it returns.
 */
function refusal(run: () => unknown): IAutoMovieMotionHumanRefusal | null {
  try {
    run();
  } catch (error: unknown) {
    if (error instanceof AutoMovieMotionHumanRefusal) return error;
    throw error;
  }
  return null;
}
