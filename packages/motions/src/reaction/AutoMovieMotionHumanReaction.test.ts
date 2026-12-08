import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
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

/**
 * Flinch on the startle's clock.
 *
 * Scenarios:
 *
 * 1. A flinch decides at `stroke`, its peak, after `strokeStart` at the start;
 *    `relax` opens at the peak and the act ends after it.
 * 2. Intensity sizes the flinch but not its clock: half and full intensity
 *    keep the same events and end.
 * 3. An intensity of 0 or above 1 refuses `parameter` on `intensity`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the peak, the unchanged clock and the refused intensities.
 * @evidence contracts/development/testing.md#behavioral-verification The public template is called on an in-memory standing entry and its plan is read.
 * @evidence contracts/development/testing.md#independent-expectations The peak follows the start, and the half-intensity plan is compared with the full one on the same seed.
 */
describe("AutoMovieMotionHumanReaction.flinch", () => {
  test("Flinch on the startle's clock", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    // The startle comes from a mark on a prop before the face.
    const source: IAutoMovieMotionHumanProp = {
      subject: "source",
      frame: { position: { x: 0, y: 0, z: 0.6 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      points: {
        mark: {
          point: { x: 0, y: 0.9 * body.measure.stature, z: 0 },
          normal: { x: 0, y: 0, z: -1 },
        },
      },
    };
    const at = { kind: "prop", subject: "source", point: "mark" } as const;
    const context = motionActionContext(body, { target: at, intensity: 1 }, { props: [source] });
    const full: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanReaction.flinch(context);
    const time = (motion: IAutoMovieMotionHumanPrepared, name: string): number =>
      motion.events.find((event) => event.name === name)!.time;
    assert.equal(full.decisive, "stroke");
    assert.ok(nclose(time(full, "strokeStart"), 0), `strokeStart at ${time(full, "strokeStart")} s`);
    assert.ok(time(full, "stroke") > 0, `the peak at ${time(full, "stroke")} s`);
    assert.ok(nclose(time(full, "relax"), time(full, "stroke")), "the return opens at the peak");
    assert.ok(full.end > time(full, "relax"), `the act ends at ${full.end} s`);
    const half: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanReaction.flinch({
      ...context,
      params: { target: at, intensity: 0.5 },
    });
    assert.deepEqual(
      half.events.map(({ name, time }) => [name, time]),
      full.events.map(({ name, time }) => [name, time]),
    );
    assert.ok(nclose(half.end, full.end));
    for (const intensity of [0, 1.5])
      assert.deepEqual(
        [
          captureRefusal(AutoMovieMotionHumanRefusal, () =>
            AutoMovieMotionHumanReaction.flinch({ ...context, params: { target: at, intensity } }),
          )?.axis,
        ],
        ["intensity"],
        `intensity ${intensity}`,
      );
  });
});
