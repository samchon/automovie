import { AutoMovieArchetypeWashingMachine } from "@automovie/archetypes";
import type { IAutoMovieVector3 } from "@automovie/interface";
import {
  AutoMovieMotionHumanAffordance,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Close a washer door from its previously open articulation through playback.
 *
 * Scenarios:
 *
 * 1. A relative close on a later action clock returns the handle to its rest
 *    position, within the hinge's range before, at and after the final stop.
 * 2. An explicitly negative authored travel still refuses at the model.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the placed hinge, later stroke and strict lower travel bound.
 * @evidence contracts/development/testing.md#behavioral-verification Runs a public operation and reads the resulting film's articulation and posed handle.
 * @evidence contracts/development/testing.md#independent-expectations A 94-degree closing displacement cancels the held opening. A half-stroke minimum-jerk share reaches 47 degrees, and closing the hinge returns its handle to the model's rest frame.
 */
export async function test_motions_affordance_operate_washer_stop(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const washer = AutoMovieArchetypeWashingMachine.create({}, 1);
  const placement: IAutoMovieVector3 = { x: 0, y: 0.914, z: 0.77 };
  const film = new AutoMovieMotionHumanPerformance({
    seed: "washer-stop",
    performers: [
      {
        subject: "resident",
        body,
        at: { x: 0.12, y: 0, z: -0.13 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      },
    ],
    props: [
      AutoMovieMotionHumanObject.prop(
        "washer",
        washer,
        { at: placement, yaw: 180, fixed: true },
        undefined,
        undefined,
        [{ articulation: "door", start: 0, duration: 0.1, travel: () => 94 }],
      ),
    ],
    composition: AutoMovieMotionHumanChain.subject("resident")
      .play({
        name: "stand",
        template: AutoMovieMotionHumanEveryday.stand,
        params: { hold: 0.3 },
      })
      .play({
        name: "operate",
        anchor: "close",
        template: AutoMovieMotionHumanAffordance.operate,
        params: {
          hand: "right",
          kind: {
            kind: "hinge",
            at: { kind: "prop", subject: "washer", point: "doorHandle" },
            swing: -94,
          },
        },
      }).node,
  });
  const start = film.time({ of: "close", event: "strokeStart" });
  const end = film.time({ of: "close", event: "strokeEnd" });
  const travel = film.state("washer");
  const handle = film.site("washer", "doorHandle");
  const midway = travel((start + end) / 2).door!;
  assert.ok(nclose(midway, 47, 1e-9), `midstroke door angle was ${midway}°`);
  const rest = washer.affordance("doorHandle").frame.translation;
  const closed: IAutoMovieVector3 = {
    x: placement.x - rest.x,
    y: placement.y + rest.y,
    z: placement.z - rest.z,
  };
  for (const second of [end - 1e-6, end, end + 0.06]) {
    const degrees = travel(second).door!;
    assert.ok(
      degrees >= 0 && nclose(degrees, 0, 1e-9),
      `closing door at ${second} s was ${degrees}°`,
    );
    assert.ok(
      vclose(handle(second).position, closed, 1e-8),
      `door handle at ${second} s missed its rest site`,
    );
  }
  assert.throws(
    () => washer.articulate({ door: -0.25 }),
    /cannot travel -0\.25/,
  );
}
