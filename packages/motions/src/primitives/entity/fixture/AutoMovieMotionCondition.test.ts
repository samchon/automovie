import { AutoMovieArchetypeElevator, AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";
import { AutoMovieCoreEntity } from "@automovie/core";
import type { IAutoMovieEntity, IAutoMovieMotionConditionClear } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionCondition } from "./AutoMovieMotionCondition";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";

const ball = (): IAutoMovieEntity =>
  AutoMovieCoreEntity.fromModel(
    requireArchetypeFixture(AutoMovieArchetypeSphericalBall.create()),
  );

/** Facing preserves the body, target, aim, half angle and interval for judging. */
test("facing requires a body to keep its aim within the half angle over the interval", () => {
  const body = { type: "subject", subject: "rider" } as const;
  const toward = { type: "world", point: { x: 3, y: 0, z: 0 } } as const;
  const condition = AutoMovieMotionCondition.facing({
    body: body as never,
    toward: toward as never,
    aim: 90,
    half: 10,
    from: 1,
    to: 2,
  });
  assert.equal(condition.type, "facing");
  assert.equal(condition.from, 1);
  assert.equal(condition.to, 2);
  assert.equal(condition.half, 10);
  assert.deepEqual(condition.body, body);
  assert.deepEqual(condition.toward, toward);
  assert.deepEqual(
    AutoMovieMotionCondition.facing({
      body: body as never,
      toward: toward as never,
      aim: 90,
      half: 10,
      from: 1,
      to: 2,
    }),
    condition,
  );
});

/** Clear keeps every mover and fixed body and judges all pairs over its interval. */
test("clear keeps the movers, fixed bodies and margins for every passing pair", () => {
  const props: Omit<IAutoMovieMotionConditionClear, "type"> = {
    movers: [
      {
        subject: "a",
        footprint: { outline: [{ x: 0, y: 0, z: 0 }], radius: 0.2 },
        margin: 0.1,
      },
    ],
    fixed: [
      {
        subject: "post",
        footprint: { outline: [{ x: 0, y: 0, z: 0 }], radius: 0.15 },
        margin: 0.05,
      },
    ],
    from: 0.5,
    to: 3.5,
  };
  const condition = AutoMovieMotionCondition.clear(props);
  assert.equal(condition.type, "clear");
  assert.equal(condition.movers.length, 1);
  assert.equal(condition.movers[0]!.subject, "a");
  assert.equal(condition.movers[0]!.margin, 0.1);
  assert.equal(condition.fixed?.length, 1);
  assert.equal(condition.fixed?.[0]!.subject, "post");
  assert.equal(condition.from, 0.5);
  assert.equal(condition.to, 3.5);
});

/** With a conveyor the walker is related to the conveyor's named band. */
test("withConveyor binds the walker to the conveyor's entity and band", () => {
  const entity = ball();
  const condition = AutoMovieMotionCondition.withConveyor(
    { entity, band: "band" },
    {
      body: { type: "subject", subject: "walker" } as never,
      from: 1,
      to: 4,
    },
  );
  assert.equal(condition.type, "with");
  assert.equal(condition.support.entity, entity.id);
  assert.equal(condition.support.link, "band");
  assert.deepEqual(condition.body, { type: "subject", subject: "walker" });
  assert.equal(condition.from, 1);
  assert.equal(condition.to, 4);
});

/** Docking holds the car at its landing and opens only the doors at that landing. */
test("docked names the car's landing height and the doors belonging to that landing", () => {
  const entity = AutoMovieCoreEntity.fromModel(
    requireArchetypeFixture(AutoMovieArchetypeElevator.create({ id: "lift" })),
  );
  const landings = [0, 3.2, 6.4];
  const condition = AutoMovieMotionCondition.docked(
    {
      entity,
      car: "car",
      landings,
      doors: [
        { link: "leftDoor", open: 0.45 },
        { link: "rightDoor", open: 0.45 },
        { link: "landingDoor", landing: 1, open: 0.45 },
      ],
    },
    1,
    { from: 2, to: 4 },
  );
  assert.equal(condition.type, "standing");
  assert.equal(condition.subject, entity.id);
  assert.equal(condition.links.car, landings[1]);
  assert.equal(condition.links.leftDoor, 0.45);
  assert.equal(condition.links.rightDoor, 0.45);
  assert.equal(condition.links.landingDoor, 0.45);
  assert.equal(condition.from, 2);
  assert.equal(condition.to, 4);
});
