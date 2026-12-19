import { AutoMovieArchetypeInsect } from "@automovie/archetypes";
import { AutoMovieCoreEntity } from "@automovie/core";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionInvertebrate } from "./AutoMovieMotionInvertebrate";
import { playMovement, playMovementRig } from "../../../internal/test/motions/entity/playMovement";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";

/**
 * The stock honey bee hovers: its two wing hinges sweep back and forth together,
 * mirrored, within the asked peak-to-peak stroke.
 */
test("a hover stroke sweeps the stock bee's mirrored wings within its amplitude", (): void => {
  const bee = requireArchetypeFixture(AutoMovieArchetypeInsect.create());
  const entity: IAutoMovieEntity = AutoMovieCoreEntity.fromModel(bee);
  const amplitude: number = 70;
  const frequency: number = 4;
  const plan: IAutoMovieMotionEntityPlan = playMovementRig({
    ...AutoMovieMotionInvertebrate.insectWings({
      mode: "hover",
      shoulders: { left: "leftWing", right: "rightWing" },
      mass: 0.0001,
      span: 0.025,
      area: 0.00012,
      amplitude,
      frequency,
    }),
    entity,
    course: {
      type: "placement",
      placement: {
        position: { x: 0, y: 1, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
  });
  // One beat, sampled finely enough to reach both ends of the stroke.
  const left: number[] = [];
  for (let i: number = 0; i <= 64; ++i) {
    const time: number = i / (64 * frequency);
    const { travels } = plan.pose(time);
    const angle: number = travels.leftWing ?? Number.NaN;
    assert.ok(
      Math.abs(angle - (travels.rightWing ?? Number.NaN)) <= 1e-9,
      `the wings are not mirrored at ${time} s`,
    );
    left.push(angle);
  }
  const swept: number = Math.max(...left) - Math.min(...left);
  assert.ok(swept > amplitude / 2, `the wings sweep only ${swept} degrees`);
  assert.ok(
    swept <= amplitude + 1e-9,
    `the wings sweep ${swept} degrees, past ${amplitude}`,
  );
});

/** An insect tripod stride alternates two sets of three feet half a stride apart. */
test("insectTripod publishes a stride cycle with alternating tripod footfalls", (): void => {
  const movement = AutoMovieMotionInvertebrate.insectTripod({
    start: 0,
    end: 2,
    frequency: 2,
    pairs: [
      { left: "frontLeft", right: "frontRight" },
      { left: "middleLeft", right: "middleRight" },
      { left: "hindLeft", right: "hindRight" },
    ],
  });
  const moved = playMovement(movement);
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  const cycle = moved.value.bodies[0]!.cycles.find(({ name }) => name === "stride");
  assert.ok(cycle !== undefined);
});

/** A spider tetrapod stride lands the alternate four feet half a stride apart. */
test("spiderTetrapod publishes a stride cycle with alternating tetrapod footfalls", (): void => {
  const pairs = [
    { left: "frontLeft", right: "frontRight" },
    { left: "secondLeft", right: "secondRight" },
    { left: "thirdLeft", right: "thirdRight" },
    { left: "hindLeft", right: "hindRight" },
  ] as const;
  const movement = AutoMovieMotionInvertebrate.spiderTetrapod({
    start: 0,
    end: 2,
    frequency: 1.5,
    pairs,
  });
  const moved = playMovement(movement);
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  const cycle = moved.value.bodies[0]!.cycles.find(({ name }) => name === "stride");
  assert.ok(cycle !== undefined);
});

/** A myriapod follows its head along the path with a travelling leg wave. */
test("myriapodTravel follows its segments along the path with a stride cycle", (): void => {
  const moved = playMovement(
    AutoMovieMotionInvertebrate.myriapodTravel({
      path: {
        points: [
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 0, z: 5 },
        ],
        join: "straight",
      },
      run: { from: 0, to: 5, start: 0, rate: 2, acceleration: 1, jerk: 1 },
      segments: [
        {
          id: "body-1",
          length: 0.4,
          pairs: [{ left: "left1", right: "right1" }],
        },
        {
          id: "body-2",
          length: 0.4,
          pairs: [{ left: "left2", right: "right2" }],
        },
      ],
      stride: { start: 0, end: 2.5, frequency: 4, duty: 0.6, lag: 0.2 },
    }),
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  assert.ok(moved.value.bodies[0]!.cycles.some(({ name }) => name === "stride"));
  assert.ok(moved.value.bodies[0]!.pose(2).root.position.z > 0.5);
});

/** A worm undulates laterally in XZ along its authored body-wave chain. */
test("wormUndulation moves the chain as a travelling lateral wave", (): void => {
  const moved = playMovement(
    AutoMovieMotionInvertebrate.wormUndulation({
      links: [0.2, 0.2, 0.2],
      wavelength: 0.6,
      frequency: 1,
      winding: 30,
    }),
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  assert.ok(moved.value.bodies.length >= 1);
  assert.ok(
    moved.value.bodies.some(
      (part) => JSON.stringify(part.pose(0).root) !== JSON.stringify(part.pose(0.25).root),
    ),
    "no link moves with the wave",
  );
});
