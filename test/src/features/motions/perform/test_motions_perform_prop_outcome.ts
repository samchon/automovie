import {
  AutoMovieEngineAir,
  AutoMovieEnginePhysicalProjectile,
} from "@automovie/engine";
import type {
  IAutoMovieBody,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropOutcome,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import { vclose } from "../../internal/vclose";
import { legs as humanPropOutcomeLegs } from "../../../../../packages/motions/src/internal/prop-flight/human-prop-outcome/legs";
import { prepareDecide as humanPropOutcomePrepareDecide } from "../../../../../packages/motions/src/internal/prop-flight/human-prop-outcome/prepareDecide";

/**
 * A bouncing prop continues through valid contacts, settles under the inward
 * gravity cutoff, and rejects invalid contact times. Authored contact material
 * determines the ground outcome and its coefficients.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names ballistic continuation, strict settling cutoff, film-time contact ordering, and material outcomes and refusals.
 * @evidence contracts/development/testing.md#behavioral-verification The exported scenario runs continuation and material checks on typed sphere records. It reads real rebound legs with a supplied plane contact callback, checks advancement, and binds material readers through `HumanPropOutcome.prepareDecide`.
 * @evidence contracts/development/testing.md#independent-expectations From unit upward speed, constant gravity g gives midpoint Y = 0.5 + g/8 and speed 1 + g/2. With inward acceleration 5 and radius 0.1, speed 1 puts the apex exactly at the cutoff. A 0.5 s contact after 0.25 s advances to 0.75 s. Literal material fields determine the expected coefficients.
 */
export function test_motions_perform_prop_outcome(): void {
  scenario_test_motions_perform_prop_outcome_continuation();
  scenario_test_motions_perform_prop_outcome_material();
}

type Input = Parameters<typeof humanPropOutcomeLegs>[0];

/**
 * A bouncing sphere distinguishes arrival from departure, accumulates relative
 * time and settles only under inward normal gravity.
 *
 * Scenarios:
 *
 * 1. Compute the subsequent plane crossings under a constant acceleration; inspect
 *    an exactly radius-high arc and its adjacent representable velocities.
 */
function scenario_test_motions_perform_prop_outcome_continuation(): void {
  const zero = { x: 0, y: 0, z: 0 },
    up = { ...zero, y: 1 };
  const frame = { position: zero, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const prop: IAutoMovieMotionHumanProp = {
    subject: "ball",
    frame,
    points: {},
    body: { mass: 1, centerOfMass: null, friction: 0, restitution: 1 },
    shapes: [
      {
        id: "ball",
        kind: "sphere",
        radius: 0.1,
        material: "elastic",
        transform: frame,
      },
    ],
  };
  const plane = AutoMovieEnginePhysicalProjectile.planeCollider(
    "floor",
    zero,
    up,
  );
  function meeting(
    time: number,
    normal: IAutoMovieVector3 = up,
  ): IAutoMovieMotionHumanPropOutcome.IMeeting {
    return {
      collider: plane.id,
      struck: { kind: "ground" },
      hit: { time, point: zero, normal },
    };
  }
  const base: Input = {
    prop,
    horizon: 2.25,
    meeting: meeting(0),
    projectile: { origin: zero, velocity: { ...zero, y: -1 }, gravity: zero },
    meet: () => null,
    settle: (m, p) => ({
      struck: m.struck,
      point: m.hit.point,
      normal: m.hit.normal!,
      velocity: AutoMovieEngineAir.prepareProjectile(p)(m.hit.time).velocity,
      offset: frame,
      outcome: "bounce",
    }),
  };
  for (const [g, count] of [
    [0, 1],
    [-2, 3],
  ] as const) {
    let queries = 0;
    const legs = humanPropOutcomeLegs({
      ...base,
      projectile: { ...base.projectile, gravity: { ...zero, y: g } },
      meet: (p, t, leave, departing) => {
        TestValidator.predicate(
          "sweep excludes only the departing contact",
          ++queries <= 3 && leave === undefined && departing === plane.id,
        );
        const hit = AutoMovieEnginePhysicalProjectile.firstContact(
          p,
          [plane],
          { start: 0, end: base.horizon - t },
          { radius: 0, thickness: Number.MAX_VALUE, departing },
        );
        return hit === null ? null : { ...meeting(hit.time), hit };
      },
    });
    TestValidator.predicate(
      "whole-second reentry or no return",
      legs.length === count &&
        queries === count &&
        legs.at(-1)!.end === Infinity &&
        legs.every((leg, i) => leg.start === i),
    );
    for (const leg of legs) {
      const state = leg.at(leg.start + 0.5);
      TestValidator.predicate(
        "independent midpoint",
        vclose(state.position, { ...zero, y: 0.5 + g / 8 }) &&
          vclose(state.velocity, { ...zero, y: 1 + g / 2 }),
      );
    }
  }
  for (const [g, speed, normal, settles] of [
    [-5, 1 - Number.EPSILON / 2, 1, true],
    [-5, 1, 1, false],
    [-5, 1 + Number.EPSILON, 1, false],
    [-5, 0.1, -1, false],
    [0, 0.1, 1, false],
  ] as const) {
    const legs = humanPropOutcomeLegs({
      ...base,
      meeting: meeting(0, { ...zero, y: normal }),
      projectile: {
        origin: zero,
        velocity: { ...zero, y: -speed * normal },
        gravity: { ...zero, y: g },
      },
    });
    TestValidator.equals(
      "normal acceleration and strict radius cutoff",
      legs.length,
      settles ? 0 : 1,
    );
    if (!settles) {
      const state = legs[0]!.at(0.5);
      TestValidator.predicate(
        "rebound from the actual face",
        vclose(state.position, { ...zero, y: (speed * normal) / 2 + g / 8 }),
      );
    }
  }
  function reads(input: Input, axis: string): boolean {
    try {
      humanPropOutcomeLegs(input);
      return false;
    } catch (error) {
      return (
        error instanceof AutoMovieMotionHumanRefusal && error.axis === axis
      );
    }
  }
  const wall = humanPropOutcomeLegs({
    ...base,
    meeting: meeting(0, { ...zero, x: 1 }),
    projectile: {
      origin: zero,
      velocity: { ...zero, x: -0.1 },
      gravity: { ...zero, y: -5 },
    },
  });
  TestValidator.predicate(
    "tangential gravity does not attach the ball to a wall",
    wall.length === 1 &&
      vclose(wall[0]!.at(0.5).position, {
        x: 0.05,
        y: -0.625,
        z: 0,
      }),
  );
  let sweeps = 0;
  const across = humanPropOutcomeLegs({
    ...base,
    meeting: meeting(0.25),
    meet: () => (++sweeps === 1 ? meeting(0.5, { ...zero, y: -1 }) : null),
  });
  TestValidator.predicate(
    "relative half-second contact ends the outgoing interval at three quarters",
    across.length === 2 &&
      across[0]!.start === 0.25 &&
      across[0]!.end === 0.75 &&
      across[1]!.start === 0.75 &&
      across[1]!.end === Infinity,
  );
  for (const value of [-1]) {
    TestValidator.predicate(
      "nonnegative initial clocks",
      reads({ ...base, horizon: value }, "horizon") &&
        reads({ ...base, meeting: meeting(value) }, "contact.time"),
    );
  }
  for (const next of [0, -1, Number.MIN_VALUE]) {
    let calls = 0;
    TestValidator.predicate(
      "later contact advances in absolute time",
      reads(
        {
          ...base,
          meeting: meeting(0.25),
          meet: () => {
            if (++calls > 1) throw new Error("duplicate sweep");
            return meeting(next);
          },
        },
        "contact.time",
      ) && calls === 1,
    );
  }
  TestValidator.equals(
    "terminal contact has no visible outgoing interval",
    humanPropOutcomeLegs({ ...base, meeting: meeting(base.horizon) }),
    [],
  );
}

/**
 * A spherical prop's contact material determines its ground continuation.
 *
 * Scenarios:
 *
 * 1. Read ground outcomes for absent material, static and kinetic friction,
 *    restitution bounds and explicit rolling resistance.
 */
function scenario_test_motions_perform_prop_outcome_material(): void {
  const frame = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const material: IAutoMovieBody = {
    mass: 1,
    centerOfMass: null,
    friction: 0.4,
    kineticFriction: 0.1,
  };
  function prop(
    body?: IAutoMovieBody,
    shaped = true,
  ): IAutoMovieMotionHumanProp {
    return {
      subject: "sphere",
      frame,
      points: {},
      body,
      shapes: shaped
        ? [
            {
              id: "sphere",
              kind: "sphere",
              radius: 0.1,
              material: "rubber",
              transform: frame,
            },
          ]
        : [],
    };
  }
  function decision(body?: IAutoMovieBody, shaped = true) {
    return humanPropOutcomePrepareDecide(prop(body, shaped))({
      kind: "ground",
    });
  }
  for (const restitution of [undefined, Infinity, -0.1, 1.1]) {
    let refused = false;
    try {
      decision({ ...material, restitution });
    } catch (error) {
      refused =
        error instanceof AutoMovieMotionHumanRefusal &&
        error.axis === "restitution" &&
        error.reason.includes("sphere");
    }
    TestValidator.predicate(
      "unusable restitution is a declared physical refusal",
      refused,
    );
  }
  for (const [kinetic, expected] of [
    [0.1, 0.1],
    [undefined, 0.4],
  ] as const) {
    const bounce = decision({
      ...material,
      kineticFriction: kinetic,
      restitution: 0.6,
    });
    TestValidator.predicate(
      "bounce preserves coefficients",
      bounce?.kind === "bounce" &&
        bounce.restitution === 0.6 &&
        bounce.friction === expected,
    );
  }
  const roll = decision({ ...material, contact: { rolling: 0.02 } });
  TestValidator.predicate(
    "declared rolling resistance",
    roll?.kind === "roll" && roll.resistance === 0.02,
  );
  TestValidator.predicate(
    "dissipative contact has no outgoing leg",
    decision({ ...material, restitution: 0 }) === undefined,
  );
  TestValidator.predicate(
    "no body, friction or shape has no default bounce",
    decision() === undefined &&
      decision({ mass: 1, centerOfMass: null }) === undefined &&
      decision(material, false) === undefined,
  );
}
