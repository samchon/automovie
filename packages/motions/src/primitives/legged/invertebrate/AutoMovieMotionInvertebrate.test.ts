import { AutoMovieArchetypeInsect } from "@automovie/archetypes";
import { AutoMovieCoreEntity } from "@automovie/core";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionInvertebrate } from "./AutoMovieMotionInvertebrate";
import { playMovementRig } from "../../../internal/test/motions/entity/playMovement";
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
