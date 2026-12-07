import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanDefaults,
  AutoMovieMotionHumanReaction,
  AutoMovieMotionHumanRefusal,
} from "../index";
import { captureRefusal } from "../internal/test/motions/captureRefusal";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import {
  motionActionContext,
} from "../internal/test/motions/motionActionContext";

/**
 * Start the capture response at the scheduled disturbance cue.
 *
 * Scenarios:
 *
 * 1. A small disturbance keeps both entry contacts without adding a footfall.
 * 2. An admitted recovery step lands one step period after the cue.
 * 3. A disturbance outside capture reach and a recovery cut short refuse.
 */
describe("sport balance recovery plan", () => {
  test("Start the capture response at the scheduled disturbance cue", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const params: AutoMovieMotionHumanReaction.IBalanceRecovery = {
      impulse: { x: 0, y: 0, z: 5 },
      wait: 0.2,
      recover: 2.8,
    };
    const context = motionActionContext(body, params, { offset: 7 });
    const absorbed: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanReaction.balanceRecovery(context);
    assert.deepEqual(absorbed.events.map(({ name }): string => name), ["disturbed"], "absorbed disturbance has no recovery footfall");
    assert.ok(nclose(absorbed.events[0]!.time, 0.2) &&
        nclose(absorbed.end, 3) &&
        absorbed.decisive === "disturbed" &&
        absorbed.contacts.filter(({ kind }): boolean => kind === "plant").length === 2, "the cue and stance keep their authored action timing");

    const beyond: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () =>
        AutoMovieMotionHumanReaction.balanceRecovery(
          motionActionContext(body, {
            ...params,
            impulse: { x: 0, y: 0, z: 1500 },
          }),
        ),
    );
    if (beyond?.kind !== "base" || beyond.axis !== "impulse" || beyond.feasible?.kind !== "range")
      throw new Error("Expected the capture limit on the impulse");
    const stepping: AutoMovieMotionHumanReaction.IBalanceRecovery = {
      ...params,
      impulse: { x: 0, y: 0, z: 0.7 * beyond.feasible.maximum! },
    };
    const recovered: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanReaction.balanceRecovery(
        motionActionContext(body, stepping),
      );
    const period: number = AutoMovieMotionHumanDefaults.number(context, {
      key: "step.period",
    }).value;
    assert.ok(nclose(
        recovered.events.find(({ name }): boolean => name === "capture1")!.time,
        0.2 + period,
      ), "the first capture is on the disturbance clock");
    const tooShort: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () =>
        AutoMovieMotionHumanReaction.balanceRecovery(
          motionActionContext(body, { ...stepping, recover: period - 1e-6 }),
        ),
    );
    assert.deepEqual([tooShort?.kind, tooShort?.axis], ["parameter", "time"], "short recovery");
  });
});
