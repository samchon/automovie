import {
  AutoMovieEngineGravity,
  AutoMovieEnginePhysicalProjectile,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHit,
  IAutoMovieProjectile,
  IAutoMovieProjectileContinue,
  IAutoMovieProjectileFirstContact,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { PhysicalTolerance } from "../../internal/PhysicalTolerance";
import { nclose } from "../../internal/nclose";

/**
 * How far a sampled rebound's apex may stand from its closed form, metres: the
 * apex is read from the flight's samples, whose spacing leaves it within a
 * millimetre.
 */
const REBOUND: number = 1e-3;

/**
 * How far a stuck projectile may rest from its embedding depth, metres: the
 * contact's resolution of a tenth of a millimetre.
 */
const REST: number = 1e-4;

/**
 * A projectile's continuation after a contact (#3478): bounce, roll, stick and
 * pass.
 *
 * Scenarios:
 *
 * 1. A ball dropped from 1 m with restitution 0.5 rebounds to 0.25 m within 1 mm
 *    (the rebound speed is half the impact speed, so the height a quarter).
 * 2. With radius 0.0365 m, the third impact becomes a roll: successive candidate
 *    rebound heights are 0.25, 0.0625 and 0.015625 m. Each search starts at
 *    zero and names the resolved floor, preserving later reentry.
 * 3. A ball touching down at 2 m/s along level ground with a rolling resistance of
 *    0.1 stops `v^2 / (2 c g)` beyond where it touched down, to the float
 *    resolution of the closed form, and at rest.
 * 4. A stick rests the point `depth` on along the velocity.
 * 5. Restitution and speed loss reject negative, greater-than-one and nonfinite
 *    values, preserve exact endpoints and the half-share response, while
 *    friction, rolling resistance and embedding depth above one remain admitted
 *    under their separate nonnegative domains.
 * 6. A thin shell of radius 0.1 m (gyration 2/3) striking level ground at (3, -1,
 *    0) m/s with restitution 0.5 and friction 1 grips: friction stops at
 *    rolling, so it leaves at 3 * 3/5 = 1.8 m/s along the ground, turning at 18
 *    rad/s, and its next bounce with that spin keeps 1.8 m/s. With friction 0.2
 *    it slides throughout and keeps 3 - 0.2 * 1.5 = 2.7 m/s. A ball falling at
 *    1 m/s onto a surface rising at 2 m/s leaves at 2
 *
 *    - 0.5 * 3 = 3.5 m/s.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes continuation through repeated bounces, sliding, rolling, sticking and material coefficient boundaries.
 * @evidence contracts/development/testing.md#behavioral-verification Finds actual floor contacts along a drop, continues them on the same clock, and exercises explicit coefficient and moving-surface fixtures.
 * @evidence contracts/development/testing.md#independent-expectations Restitution 0.5 quarters each rebound height. The roll stop follows v²/(2cg), a gripping shell leaves at 1.8 m/s and a sliding shell leaves at 2.7 m/s.
 */
export function test_engine_physics_projectile_continue_bounce(): void {
  const ground: IAutoMovieProjectileFirstContact.ICollider =
    AutoMovieEnginePhysicalProjectile.planeCollider(
      "ground",
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
    );
  const drop: IAutoMovieProjectile = {
    origin: { x: 0, y: 1, z: 0 },
    velocity: { x: 0, y: 0, z: 0 },
    gravity: AutoMovieEngineGravity.DOWN,
  };
  function first(p: IAutoMovieProjectile): IAutoMovieHit {
    return AutoMovieEnginePhysicalProjectile.firstContact(
      p,
      [ground],
      { from: 0, to: 5 },
      {
        departing: ground.id,
        radius: 0,
        thickness: 0.05,
      },
    )!;
  }

  // 1. Half the speed, a quarter of the height.
  const hit: IAutoMovieHit = first(drop);
  const after: IAutoMovieProjectileContinue.ISegment =
    AutoMovieEnginePhysicalProjectile.continueFlight(drop, hit, {
      kind: "bounce",
      restitution: 0.5,
      friction: 0,
    });
  const rebound: number =
    after.kind === "flight"
      ? after.projectile.velocity.y ** 2 / (2 * AutoMovieEngineGravity.STANDARD)
      : NaN;
  TestValidator.predicate(
    `the ball rebounds to a quarter of its height (${rebound.toFixed(4)} m)`,
    Math.abs(rebound - 0.25) <= REBOUND,
  );

  // 2. The first two rebound heights exceed the radius; the third does not.
  let current: IAutoMovieProjectile = {
    ...drop,
    velocity: { x: 1, y: 0, z: 0 },
  };
  let rolled: boolean = false;
  for (let k: number = 0; k < 3; k++) {
    const next: IAutoMovieProjectileContinue.ISegment =
      AutoMovieEnginePhysicalProjectile.continueFlight(
        current,
        first(current),
        {
          kind: "bounce",
          restitution: 0.5,
          friction: 0,
          roll: { radius: 0.0365, resistance: 0.1 },
        },
      );
    TestValidator.predicate(
      `impact ${k + 1} follows its e²h/radius comparison`,
      k < 2 ? next.kind === "flight" : next.kind === "roll",
    );
    if (next.kind === "roll") rolled = true;
    else if (next.kind === "flight") current = next.projectile;
  }
  TestValidator.predicate("the bounces end in a roll", rolled);

  // 3. A roll stops at v²/(2cg).
  const rolling: IAutoMovieProjectileContinue.ISegment =
    AutoMovieEnginePhysicalProjectile.continueFlight(
      {
        ...drop,
        origin: { x: 0, y: 0.0001, z: 0 },
        velocity: { x: 2, y: -0.01, z: 0 },
      },
      first({
        ...drop,
        origin: { x: 0, y: 0.0001, z: 0 },
        velocity: { x: 2, y: -0.01, z: 0 },
      }),
      { kind: "roll", resistance: 0.1 },
    );
  // The roll starts where the ball touched down, with its speed along the
  // ground there (2 m/s, gravity having no horizontal part).
  const start: number = rolling.kind === "roll" ? rolling.origin.x : NaN;
  const stop: number =
    start + (2 * 2) / (2 * 0.1 * AutoMovieEngineGravity.STANDARD);
  const rest = AutoMovieEnginePhysicalProjectile.continuedAt(rolling, 100);
  // The closed form's few operations at float resolution.
  const resolution: number = Number.EPSILON * stop * 2 ** 4;
  TestValidator.predicate(
    `the roll stops where v²/(2cg) from its start puts it (${rest.position.x.toFixed(6)} of ${stop.toFixed(6)} m)`,
    Math.abs(rest.position.x - stop) <= resolution &&
      AutoMovieEngineVector3.length(rest.velocity) === 0,
  );

  // 4. A stick rests on along the velocity.
  const stuck: IAutoMovieProjectileContinue.ISegment =
    AutoMovieEnginePhysicalProjectile.continueFlight(drop, hit, {
      kind: "stick",
      depth: 0.02,
    });
  TestValidator.predicate(
    "a stick rests its point the depth on along the velocity",
    stuck.kind === "rest" && Math.abs(stuck.position.y - -0.02) <= REST,
  );

  // 5. Only restitution and lost-speed shares have the unit upper bound.
  const failures: string[] = [];
  const flight: IAutoMovieProjectile = {
    origin: { x: 0, y: 0, z: 0 },
    velocity: { x: 2, y: -1, z: 0 },
    gravity: { x: 0, y: 0, z: 0 },
  };
  const contact: IAutoMovieHit = {
    time: 0,
    point: flight.origin,
    normal: { x: 0, y: 1, z: 0 },
  };
  for (const kind of ["bounce", "pass"] as const)
    for (const value of [-Number.MIN_VALUE, 1 + Number.EPSILON, 2]) {
      const outcome: IAutoMovieProjectileContinue.IOutcome =
        kind === "bounce"
          ? { kind, restitution: value, friction: 0 }
          : { kind, loss: value };
      let refused: boolean = false;
      try {
        AutoMovieEnginePhysicalProjectile.continueFlight(
          flight,
          contact,
          outcome,
        );
      } catch (error) {
        refused = error instanceof RangeError;
      }
      if (!refused) failures.push(`${kind} share ${value} was not refused`);
    }

  /** Preserve all independent admissible-control findings in this round. */
  function accepts(label: string, read: () => boolean): void {
    try {
      if (!read()) failures.push(label);
    } catch (error) {
      failures.push(`${label}: ${String(error)}`);
    }
  }
  for (const kind of ["bounce", "pass"] as const)
    for (const value of [0, 0.5, 1])
      accepts(`${kind} admitted share ${value}`, (): boolean => {
        const outcome: IAutoMovieProjectileContinue.IOutcome =
          kind === "bounce"
            ? { kind, restitution: value, friction: 0 }
            : { kind, loss: value };
        const continued: IAutoMovieProjectileContinue.ISegment =
          AutoMovieEnginePhysicalProjectile.continueFlight(
            flight,
            contact,
            outcome,
          );
        return (
          continued.kind === "flight" &&
          nclose(
            continued.projectile.velocity.x,
            kind === "bounce" ? 2 : 2 * (1 - value),
            0,
          ) &&
          nclose(
            continued.projectile.velocity.y,
            kind === "bounce" ? value : -(1 - value),
            0,
          )
        );
      });
  accepts("friction above one keeps its nonnegative domain", (): boolean => {
    const continued: IAutoMovieProjectileContinue.ISegment =
      AutoMovieEnginePhysicalProjectile.continueFlight(flight, contact, {
        kind: "bounce",
        restitution: 0.5,
        friction: 2,
      });
    return (
      continued.kind === "flight" &&
      nclose(continued.projectile.velocity.x, 0, 0) &&
      nclose(continued.projectile.velocity.y, 0.5, 0)
    );
  });
  accepts(
    "rolling resistance above one keeps its nonnegative domain",
    (): boolean => {
      const continued: IAutoMovieProjectileContinue.ISegment =
        AutoMovieEnginePhysicalProjectile.continueFlight(
          { ...flight, gravity: AutoMovieEngineGravity.DOWN },
          contact,
          { kind: "roll", resistance: 2 },
        );
      return (
        continued.kind === "roll" &&
        nclose(continued.deceleration, 2 * AutoMovieEngineGravity.STANDARD, 0)
      );
    },
  );
  accepts(
    "embedding depth above one keeps its nonnegative domain",
    (): boolean => {
      const continued: IAutoMovieProjectileContinue.ISegment =
        AutoMovieEnginePhysicalProjectile.continueFlight(flight, contact, {
          kind: "stick",
          depth: 2,
        });
      return (
        continued.kind === "rest" &&
        nclose(
          AutoMovieEngineVector3.length(continued.position),
          2,
          PhysicalTolerance.ROUNDING,
        )
      );
    },
  );

  // 6. A ball's spin takes up the sliding: friction stops at rolling.
  const level: IAutoMovieHit = {
    time: 0,
    point: { x: 0, y: 0, z: 0 },
    normal: { x: 0, y: 1, z: 0 },
  };
  const oblique: IAutoMovieProjectile = {
    origin: { x: 0, y: 0, z: 0 },
    velocity: { x: 3, y: -1, z: 0 },
    gravity: { x: 0, y: 0, z: 0 },
  };
  const shell: IAutoMovieProjectileContinue.IBall = {
    radius: 0.1,
    gyration: 2 / 3,
  };
  const gripped: IAutoMovieProjectileContinue.ISegment =
    AutoMovieEnginePhysicalProjectile.continueFlight(oblique, level, {
      kind: "bounce",
      restitution: 0.5,
      friction: 1,
      ball: shell,
    });
  accepts("a gripping shell keeps 3/5 of its sliding speed", (): boolean =>
    gripped.kind === "flight"
      ? nclose(
          gripped.projectile.velocity.x,
          1.8,
          PhysicalTolerance.ROUNDING,
        ) &&
        nclose(
          gripped.projectile.velocity.y,
          0.5,
          PhysicalTolerance.ROUNDING,
        ) &&
        gripped.spin !== undefined &&
        nclose(gripped.spin.z, -18, PhysicalTolerance.ACCUMULATED) &&
        nclose(gripped.spin.x, 0, 0) &&
        nclose(gripped.spin.y, 0, 0)
      : false,
  );
  accepts("a rolling shell's next bounce keeps its speed", (): boolean => {
    if (gripped.kind !== "flight" || gripped.spin === undefined) return false;
    const again: IAutoMovieProjectileContinue.ISegment =
      AutoMovieEnginePhysicalProjectile.continueFlight(
        {
          ...oblique,
          velocity: { x: gripped.projectile.velocity.x, y: -1, z: 0 },
        },
        level,
        {
          kind: "bounce",
          restitution: 0.5,
          friction: 1,
          ball: { ...shell, spin: gripped.spin },
        },
      );
    return (
      again.kind === "flight" &&
      nclose(again.projectile.velocity.x, 1.8, PhysicalTolerance.ACCUMULATED)
    );
  });
  accepts("a ball that slides throughout keeps Coulomb's loss", (): boolean => {
    const slid: IAutoMovieProjectileContinue.ISegment =
      AutoMovieEnginePhysicalProjectile.continueFlight(oblique, level, {
        kind: "bounce",
        restitution: 0.5,
        friction: 0.2,
        ball: shell,
      });
    return (
      slid.kind === "flight" &&
      nclose(slid.projectile.velocity.x, 2.7, PhysicalTolerance.ROUNDING)
    );
  });
  accepts(
    "a moving surface returns the ball relative to itself",
    (): boolean => {
      const struck: IAutoMovieProjectileContinue.ISegment =
        AutoMovieEnginePhysicalProjectile.continueFlight(
          { ...oblique, velocity: { x: 0, y: -1, z: 0 } },
          level,
          {
            kind: "bounce",
            restitution: 0.5,
            friction: 0,
            surface: { x: 0, y: 2, z: 0 },
          },
        );
      return (
        struck.kind === "flight" && nclose(struck.projectile.velocity.y, 3.5, 0)
      );
    },
  );
  TestValidator.predicate(
    `continuation coefficient findings: ${failures.join("; ")}`,
    failures.length === 0,
  );
}
