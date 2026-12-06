import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSwimImmersed,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanSwimming,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";

/**
 * Place the immersed swimming template's events on its authored clock.
 *
 * Scenarios:
 * 1. Float supine with no rigid supports and an `afloat` cue at entry.
 * 2. Place a breaststroke on a shorter clock, retaining its start and end cues
 *    with different tempo and seed inputs.
 * 3. Refuse dry entry, a hand in use, an impossible trim and invalid timing,
 *    water density or stroke speed.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names both modes, their action seconds and the covered refusal axes.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the two modes through the exported swimming template.
 * @evidence contracts/development/testing.md#independent-expectations The authored duration, mode and entry inputs set the expected event seconds and support decisions directly.
 */
export async function test_motions_sport_swim_immersed(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const water = { surface: 1.2, density: 1_500 };
  const duration: number = 0.83;
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 1, z: 0 },
    yaw: 0,
    pitch: -90,
    roll: 0,
    joints: body.relaxed,
    limbs: {},
  };
  const options: motionActionContext.IOptions = {
    posture,
    base: { kind: "immersed" },
    supports: [],
  };
  const params: IAutoMovieMotionHumanSwimImmersed = { duration, water };
  const float: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanSwimming.immersed(
    motionActionContext(body, params, options),
  );
  assert.equal(float.end, duration);
  assert.equal(float.ends?.kind, "immersed");
  assert.equal(float.contacts.length, 0);
  assert.equal(float.events.find(({ name }) => name === "afloat")?.time, 0);

  const stroke: IAutoMovieMotionHumanSwimImmersed = {
    ...params,
    stroke: "breaststroke",
    speed: 0,
  };
  const prone = { ...options, posture: { ...posture, pitch: 90 } };
  const active: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanSwimming.immersed(
    motionActionContext(body, stroke, { ...prone, seed: "stroke", tempo: 1.5 }),
  );
  assert.equal(active.end, duration);
  assert.equal(active.ends?.kind, "immersed");
  assert.equal(active.contacts.length, 0);
  assert.equal(active.events.find(({ name }) => name === "stroke1")?.time, 0);
  assert.equal(
    active.events.find(({ name }) => name === "relax")?.time,
    duration,
  );

  for (const [input, entry, axis] of [
    [params, { ...options, base: { kind: "standing" } }, "base"],
    [params, { ...options, holds: { left: "prop" } }, "leftHand"],
    [{ ...params, water: { ...water, density: 1 } }, options, "water.density"],
    [{ ...params, water: { ...water, density: 0 } }, options, "water.density"],
    [{ ...params, duration: 0 }, options, "duration"],
    [{ ...params, speed: -0.01 }, options, "speed"],
    [{ ...stroke, speed: 0.01 }, prone, "speed"],
  ] as const satisfies readonly [
    IAutoMovieMotionHumanSwimImmersed, motionActionContext.IOptions, string,
  ][]) {
    assert.throws(
      () => AutoMovieMotionHumanSwimming.immersed(motionActionContext(body, input, entry)),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal && error.axis === axis,
    );
  }
}
