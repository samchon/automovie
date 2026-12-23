import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import { AutoMovieArchetypeBird } from "@automovie/archetypes";

import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieRigidTransform,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionBird } from "./AutoMovieMotionBird";
import { type IMovementModel, movementModel, playMovementRig } from "../../../internal/test/motions/entity/playMovement";

// Pennycuick (1990) gives a 0.647 m span and 0.064 m² area for the pigeon.
const span: number = 0.647;
const mass: number = 0.32;

function pigeon(): IMovementModel {
  return movementModel(AutoMovieArchetypeBird.create({ location: here(), length: 0.33, span, mass }));
}

/**
 * A bounding flap binds both shoulders and both wrist folds of the stock bird:
 * the shoulders swing the authored stroke, the posed wrists fall at the
 * stroke's bottom, and the hands tuck in the bound's pause.
 */
test("the bird flight flaps and bounds the stock bird archetype on its own hinges", (): void => {
  const bird: IMovementModel = pigeon();
  const plan: ReturnType<typeof playMovementRig> = playMovementRig(
    AutoMovieMotionBird.flight({
      model: bird.reference,
      wings: {
        mode: "flapBound",
        mass,
        span,
        area: 0.064,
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
    bird,
  );

  // A 2 Hz stroke from 10 s bottoms a quarter second later, each shoulder
  // half the 80 degree amplitude down.
  const bottom: IAutoMovieMotionPose<string> = plan.pose(10.25);
  for (const side of ["left", "right"] as const)
    assert.ok(
      Math.abs((bottom.travels[`${side}Shoulder`] ?? 0) + 40) <= 1e-9,
      `${side} shoulder at the bottom: ${bottom.travels[`${side}Shoulder`]}`,
    );
  const rest: ReturnType<typeof playMovementRig> = playMovementRig({
    type: "entity",
    model: bird.reference,
    course: { type: "placement", placement: bottom.root },
    start: 10,
    end: 11,
  }, bird);
  for (const side of ["left", "right"] as const) {
    const wrist: string = `${side}Wrist`;
    const low: IAutoMovieRigidTransform | null = plan.frame("link", wrist, 10.25);
    const spread: IAutoMovieRigidTransform | null = rest.frame("link", wrist, 10.25);
    assert.ok(low && spread);
    assert.ok(low.position.y < spread.position.y - 0.03, `${side} wrist falls at the bottom`);
  }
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
  const bird: IMovementModel = pigeon();
  const rest: ReturnType<typeof playMovementRig> = playMovementRig({
    type: "entity", model: bird.reference, start: 0, end: 1,
  }, bird);
  const knee: IAutoMovieRigidTransform | null = rest.frame("link", "leftKnee", 0);
  assert.ok(knee);
  const speed: number = 0.15;
  const trajectory: IAutoMovieMotionTrajectory.ITrajectory = {
    start: { x: 0, z, heading: 0 },
    legs: [{ kind: "straight", length: 0.24 }],
    cruise: speed,
    startSpeed: speed,
    endSpeed: speed,
  };
  const plan: ReturnType<typeof playMovementRig> = playMovementRig(
    AutoMovieMotionBird.walk({
      model: bird.reference,
      trajectory,
      ground: { type: "plane", height: 0 },
      reference: knee.position.y,
      feet: { left: "leftFoot", right: "rightFoot" },
      gait: {
        phases: { left: 0, right: 0.5 },
        rows: [{ speed, stride: 0.4, deviation: 0, stance: 0.25 }],
        bob: 0,
        nod: { range: 0, timing: "bob" },
        fold: { legs: 0 },
        lift: { legs: 0.1 },
      },
    }),
    bird,
  );
  const steps: number = 200;
  for (const side of ["left", "right"] as const) {
    const foot = `${side}Foot` as const;
    let before: IAutoMovieVector3 | null = null;
    let planted: number = 0;
    for (let i = 0; i <= steps; ++i) {
      const t: number = plan.start + ((plan.end - plan.start) * i) / steps;
      const frame: IAutoMovieRigidTransform | null = plan.frame("effector", foot, t);
      assert.ok(frame);
      const at: IAutoMovieVector3 = frame.position;
      const down: boolean = Math.abs(at.y) <= 0.002;
      if (down && before !== null)
        assert.ok(
          AutoMovieGeometryVector3.distance(before, at) <= 0.005,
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
  const bird: IMovementModel = pigeon();
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionBird.bindWings(
      {
        model: bird.reference,
        wings: {
          mode: "flapBound",
          mass,
          span,
          area: 0.064,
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
    bird,
  );
  const bottom: IAutoMovieMotionPose<string> = plan.pose(10.25);
  assert.ok(Math.abs((bottom.travels.leftShoulder ?? 0) + 40) <= 1e-9);
  assert.ok(Math.abs((bottom.travels.rightShoulder ?? 0) + 40) <= 1e-9);
});
