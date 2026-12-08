import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanLocomotion,
} from "../index";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";

describe("AutoMovieMotionHumanLocomotion.tiptoe", () => {
  /**
   * Tiptoe two metres ahead on the balls of the feet.
   *
   * Scenarios:
   *
   * 1. The walk arrives inside its window and both feet bear at rest after it.
   * 2. With the heels held off the floor the pelvis rides higher over the
   *    travel, on average, than a slow walk along the same route in the same
   *    window.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the window, the final support and the raised pelvis.
   * @evidence contracts/development/testing.md#behavioral-verification The public template is called on an in-memory standing entry and its posture is read by the public evaluator.
   * @evidence contracts/development/testing.md#independent-expectations The comparison is the public slow walk on the same route and clock.
   */
  test("tiptoes to the target inside the window with the pelvis above a slow walk's", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const options: motionActionContext.IOptions = { offset: 3 };
    const target: IAutoMovieMotionFrameTargetWorld = {
      type: "world",
      transform: {
        position: { x: 0, y: 0, z: 2 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLocomotion.ITiptoe> =
      motionActionContext(body, { target, wait: 0.4, seconds: 6, hold: 0.2 }, options);
    const tiptoe: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanLocomotion.tiptoe(context);
    const arrive: number = tiptoe.events.find((event) => event.name === "arrive")!.time;
    assert.equal(tiptoe.decisive, "arrive");
    assert.ok(arrive > 0.4 && arrive <= 6.4, `arrives at ${arrive} s`);
    assert.ok(Math.abs(tiptoe.end - 6.6) < 1e-9, `ends at ${tiptoe.end} s`);
    for (const part of ["leftFoot", "rightFoot"] as const)
      assert.ok(
        tiptoe.contacts.some(
          (contact) =>
            contact.part === part &&
            contact.kind === "plant" &&
            contact.start * tiptoe.end <= 6.5 &&
            contact.end * tiptoe.end >= 6.5,
        ),
        `${part} bears at rest`,
      );

    const walk: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanLocomotion.travel(
      motionActionContext<AutoMovieMotionHumanLocomotion.ITravel>(
        body,
        { mode: "walk", speed: "slow", path: [{ x: 0, y: 0, z: 2 }], wait: 0.4, seconds: 6, hold: 0.2 },
        options,
      ),
    );
    const mean = (motion: IAutoMovieMotionHumanPrepared): number => {
      const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
        AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
      const samples: number[] = Array.from({ length: 41 }, (_, i) => 0.6 + (i / 40) * 3);
      return (
        samples.reduce((sum, t) => sum + read(t, [], undefined, context.entry.posture).root.y, 0) /
        samples.length
      );
    };
    const raised: number = mean(tiptoe);
    const flat: number = mean(walk);
    assert.ok(raised > flat, `tiptoe pelvis ${raised} m against the slow walk's ${flat} m`);
  });
});
