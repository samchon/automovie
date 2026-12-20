import {
  AutoMovieCoreEntity,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMotionTrajectoryPlanner,
} from "@automovie/core";
import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import { AutoMovieArchetypeBird } from "@automovie/archetypes";

import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionBird } from "./AutoMovieMotionBird";
import { playMovementRig } from "../../../internal/test/motions/entity/playMovement";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";

/**
 * A bounding flap binds both shoulders and both wrist folds of the stock bird:
 * the shoulders swing the authored stroke, the posed wrists fall at the
 * stroke's bottom, and the hands tuck in the bound's pause.
 */
test("the bird flight flaps and bounds the stock bird archetype on its own hinges", (): void => {
  const bird = requireArchetypeFixture(AutoMovieArchetypeBird.create());
  const entity: IAutoMovieEntity = AutoMovieCoreEntity.fromModel(bird);
  // Pennycuick (1990): a 0.647 m pigeon wing pair spans 0.064 m^2; the area
  // scales with the drawn span squared at the same shape.
  const span: number = bird.dimensions.span ?? Number.NaN;
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionBird.flight({
      entity,
      wings: {
        mode: "flapBound",
        mass: bird.dimensions.mass ?? Number.NaN,
        span,
        area: 0.064 * (span / 0.647) ** 2,
        frequency: 2,
        amplitude: 80,
        duty: 0.5,
        shoulders: { left: "leftShoulder", right: "rightShoulder" },
        folds: {
          left: { link: "leftWrist", folded: 60 },
          right: { link: "rightWrist", folded: 60 },
        },
      },
      course: {
        start: { time: 10, position: { x: 0, y: 3, z: 0 }, heading: 0, climb: 0, speed: 4 },
        legs: [{ type: "climb", length: 5.5, angle: 0, speed: 4 }],
        acceleration: 2,
        deceleration: 2,
      },
    }),
  );

  // A 2 Hz stroke from 10 s bottoms a quarter second later, each shoulder
  // half the 80 degree amplitude down.
  const bottom: IAutoMovieMotionPose<string> = plan.pose(10.25);
  for (const side of ["left", "right"] as const)
    assert.ok(
      Math.abs((bottom.travels[`${side}Shoulder`] ?? 0) + 40) <= 1e-9,
      `${side} shoulder at the bottom: ${bottom.travels[`${side}Shoulder`]}`,
    );
  const prepared = AutoMovieCoreEntity.prepare(entity);
  const rest = prepared.pose({ root: bottom.root, links: {}, travels: {} }).links;
  const low = prepared.pose(bottom).links;
  for (const side of ["left", "right"] as const)
    assert.ok(
      low[`${side}Wrist`]!.position.y < rest[`${side}Wrist`]!.position.y - 0.03,
      `${side} wrist falls at the bottom`,
    );
  // In the bound's pause the hands are tucked on their folds.
  const pause: IAutoMovieMotionPose<string> = plan.pose(10.75);
  for (const side of ["left", "right"] as const)
    assert.ok(
      Math.abs((pause.travels[`${side}Wrist`] ?? 0) - 60) <= 1e-9,
      `${side} wrist tucked in the pause: ${pause.travels[`${side}Wrist`]}`,
    );
});

/**
 * The stock pigeon walks a short course: whenever a foot stands on the ground
 * it lies on the floor within the rigid tolerance and does not slip between
 * samples.
 */
test.each([0, -0.12])("the stock pigeon plants each foot with course origin z=%s", (z: number): void => {
  const entity: IAutoMovieEntity = AutoMovieCoreEntity.fromModel(
    requireArchetypeFixture(AutoMovieArchetypeBird.create()),
  );
  const prepared: IAutoMovieEntity.IPrepared<string> = AutoMovieCoreEntity.prepare(entity);
  const rest = prepared.pose({
    root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    links: {},
    travels: {},
  });
  const knee: number = rest.links.leftKnee!.position.y;
  const speed: number = 0.15;
  const course = AutoMovieCoreMotionTrajectoryPlanner.plan({
    start: { x: 0, z, heading: 0 },
    legs: [{ kind: "straight", length: 0.24 }],
    cruise: speed,
    startSpeed: speed,
    endSpeed: speed,
  });
  if (!course.success) assert.fail(course.errors[0]!.reason);
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionBird.walk({
      entity,
      trajectory: course.value,
      body: { withers: knee, hip: knee },
      reference: knee,
      gait: {
        rows: [{ speed, stride: 0.4, deviation: 0, stance: 0.25 }],
        bob: 0,
        nod: { range: 0, timing: "bob" },
        fold: { legs: 0 },
        lift: { legs: 0.1 },
      },
    }),
  );
  const steps: number = 200;
  for (const side of ["left", "right"] as const) {
    const foot = `${side}Foot` as const;
    let before: IAutoMovieVector3 | null = null;
    let planted: number = 0;
    for (let i = 0; i <= steps; ++i) {
      const t: number = plan.start + ((plan.end - plan.start) * i) / steps;
      const at: IAutoMovieVector3 = prepared.pose(plan.pose(t)).effectors[foot]!.position;
      const down: boolean = Math.abs(at.y) <= AutoMovieCoreFilmTolerance.RIGID;
      if (down && before !== null)
        assert.ok(
          AutoMovieGeometryVector3.distance(before, at) <= AutoMovieCoreFilmTolerance.SLIP,
          `${foot} slips at ${t} s`,
        );
      if (down) ++planted;
      before = down ? at : null;
    }
    assert.ok(planted > 0, `${foot} never stands on the ground`);
  }
});

/** Binding wings to a prepared flight course beats both shoulders over that course. */
test("bindWings plays the authored wingbeat over a supplied course", (): void => {
  const bird = requireArchetypeFixture(AutoMovieArchetypeBird.create());
  const entity: IAutoMovieEntity = AutoMovieCoreEntity.fromModel(bird);
  const span: number = bird.dimensions.span ?? Number.NaN;
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionBird.bindWings(
      {
        entity,
        wings: {
          mode: "flapBound",
          mass: bird.dimensions.mass ?? Number.NaN,
          span,
          area: 0.064 * (span / 0.647) ** 2,
          frequency: 2,
          amplitude: 80,
          duty: 0.5,
          shoulders: { left: "leftShoulder", right: "rightShoulder" },
          folds: {
            left: { link: "leftWrist", folded: 60 },
            right: { link: "rightWrist", folded: 60 },
          },
        },
      },
      {
        type: "flight",
        start: { time: 10, position: { x: 0, y: 3, z: 0 }, heading: 0, climb: 0, speed: 4 },
        legs: [{ type: "climb", length: 5.5, angle: 0, speed: 4 }],
        acceleration: 2,
        deceleration: 2,
      },
    ),
  );
  const bottom: IAutoMovieMotionPose<string> = plan.pose(10.25);
  assert.ok(Math.abs((bottom.travels.leftShoulder ?? 0) + 40) <= 1e-9);
  assert.ok(Math.abs((bottom.travels.rightShoulder ?? 0) + 40) <= 1e-9);
});
