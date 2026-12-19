import { AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";
import { AutoMovieCoreEntity, AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionCondition,
  IAutoMovieMotionConditionVerdict,
  IAutoMovieMotionFixture,
  IAutoMovieMotionMovement,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionCondition } from "./AutoMovieMotionCondition";
import { AutoMovieMotionFixture } from "./AutoMovieMotionFixture";
import { playMovement } from "../../../internal/test/motions/entity/playMovement";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";

describe("AutoMovieMotionCondition", () => {
  test("clear holds for two bodies kept a metre apart over the interval and breaches, naming the pair and its margin, when they stand a quarter metre apart", (): void => {
    const verdict = (apart: number) => judge(
      AutoMovieMotionCondition.clear({ movers: [{ subject: "a", margin: 0.1 }, { subject: "b", margin: 0.1 }], from: 0, to: 2 }),
      [placed(ball("a"), { x: 0, y: 0, z: 0 }), placed(ball("b"), { x: apart, y: 0, z: 0 })],
    );
    assert.deepEqual(
      { far: verdict(1), near: breach(verdict(0.25)) },
      {
        far: { holds: [{ from: 0, to: 2 }], breaches: [] },
        near: { subject: "a", other: "b", required: 0.1, short: true },
      },
    );
  });

  test("facing holds while a body's heading keeps the aim on its target and breaches by the degrees off it when the target lies to its side", (): void => {
    const verdict = (toward: IAutoMovieVector3) => judge(
      AutoMovieMotionCondition.facing({
        body: { type: "root", entity: "a" },
        toward: { type: "world", transform: { position: toward, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        aim: 0,
        half: 10,
        from: 0,
        to: 2,
      }),
      [placed(ball("a"), { x: 0, y: 0, z: 0 })],
    );
    const side = verdict({ x: 5, y: 0, z: 0 });
    assert.deepEqual(
      {
        ahead: verdict({ x: 0, y: 0, z: 5 }),
        side: typeof side === "string"
          ? side
          : side.breaches.map(({ subject, measured, required }) => ({ subject, right: Math.abs(measured - 90) <= AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE, required })),
      },
      {
        ahead: { holds: [{ from: 0, to: 2 }], breaches: [] },
        side: [{ subject: "a", right: true, required: 10 }],
      },
    );
  });

  test("withConveyor holds for a walker carried the way the band runs and breaches, by the metres gone back along the band, for one walking slower than it", (): void => {
    const verdict = (speed: number) => judge(
      AutoMovieMotionCondition.withConveyor(WALKWAY, { body: { type: "root", entity: "walker" }, from: 0, to: 2 }),
      [
        AutoMovieMotionFixture.conveyor(WALKWAY),
        {
          type: "entity",
          entity: ball("walker"),
          course: { type: "translation", frame: { position: { x: 0, y: 0, z: 0.5 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, velocity: { x: 0, y: 0, z: speed } },
        },
      ],
    );
    const against = verdict(0.2);
    assert.deepEqual(
      {
        along: verdict(1),
        against: typeof against === "string"
          ? against
          : against.breaches.map(({ subject, other, measured, required }) => ({
              subject,
              other,
              back: Math.abs(measured - (0.2 - WALKWAY.speed) * 2) <= AutoMovieCoreFilmTolerance.RIGID,
              required,
            })),
      },
      {
        along: { holds: [{ from: 0, to: 2 }], breaches: [] },
        against: [{ subject: "walker", other: "belt", back: true, required: 0 }],
      },
    );
  });

  test("docked asks a car resting at the ground to stand at the first landing above with its own door and that landing's door open, and leaves the other landing's door out", (): void => {
    const lift: IAutoMovieEntity = movementRig.on("lift", {
      car: movementRig.prismatic({ x: 0, y: 1, z: 0 }, 0, 10),
      carDoor: movementRig.prismatic({ x: 1, y: 0, z: 0 }, 0, 0.5),
      firstDoor: movementRig.prismatic({ x: 1, y: 0, z: 0 }, 0, 0.5),
      secondDoor: movementRig.prismatic({ x: 1, y: 0, z: 0 }, 0, 0.5),
    });
    const verdict = judge(
      AutoMovieMotionCondition.docked(
        {
          entity: lift,
          car: "car",
          landings: [0, 3.2, 6.4],
          doors: [
            { link: "carDoor", open: 0.45 },
            { link: "firstDoor", landing: 1, open: 0.4 },
            { link: "secondDoor", landing: 2, open: 0.35 },
          ],
        },
        1,
        { from: 2, to: 4 },
      ),
      [placed(lift, { x: 0, y: 0, z: 0 })],
    );
    assert.deepEqual(
      typeof verdict === "string"
        ? verdict
        : verdict.breaches
            .map(({ subject, other, measured, required }) => ({ subject, other, measured, required }))
            .sort((x, y) => String(x.other).localeCompare(String(y.other))),
      [
        { subject: "lift", other: "car", measured: 0, required: 3.2 },
        { subject: "lift", other: "carDoor", measured: 0, required: 0.45 },
        { subject: "lift", other: "firstDoor", measured: 0, required: 0.4 },
      ],
    );
  });
});

/** A level walkway running its belt along `+Z` at half a metre a second. */
const WALKWAY: IAutoMovieMotionFixture.IConveyorProps = {
  entity: movementRig.entity("walkway", [
    movementRig.bone("base", null, { x: 0, y: 0, z: 0 }, { type: "fixed" }),
    movementRig.bone("belt", "base", { x: 0, y: 0, z: 0 }, movementRig.prismatic({ x: 0, y: 0, z: 1 }, -Infinity, Infinity)),
  ]),
  placement: movementRig.ORIGIN,
  kind: "walkway",
  band: "belt",
  incline: 0,
  pitch: 0.4,
  speed: 0.5,
  direction: 1,
  epoch: 0,
  path: [
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 5 },
    { x: 0, y: -0.4, z: 5 },
    { x: 0, y: -0.4, z: 0 },
  ],
};

/**
 * The verdict of a condition on played movements, or why it has none. Each
 * movement must play; no public command judges a condition yet (#5434).
 */
function judge(
  condition: IAutoMovieMotionCondition,
  movements: readonly IAutoMovieMotionMovement[],
): IAutoMovieMotionConditionVerdict | string {
  for (const movement of movements) {
    const moved = playMovement(movement);
    if (!moved.success) return JSON.stringify(moved.errors);
  }
  return `no public service judges a ${condition.type} condition (#5434)`;
}

/** The first breach of a pair, with whether it comes nearer than it must. */
function breach(verdict: IAutoMovieMotionConditionVerdict | string) {
  if (typeof verdict === "string") return verdict;
  const first = verdict.breaches[0];
  return first === undefined
    ? "no breach"
    : { subject: first.subject, other: first.other, required: first.required, short: first.measured < first.required };
}

/** A ball named by its subject. */
function ball(id: string): IAutoMovieEntity {
  return AutoMovieCoreEntity.fromModel(requireArchetypeFixture(AutoMovieArchetypeSphericalBall.create({ id })));
}

/** An entity standing unrotated at a point throughout. */
function placed(entity: IAutoMovieEntity, at: IAutoMovieVector3): IAutoMovieMotionMovement {
  return { type: "entity", entity, course: { type: "placement", placement: { position: at, rotation: { x: 0, y: 0, z: 0, w: 1 } } } };
}
