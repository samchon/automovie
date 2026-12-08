import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanStrike,
} from "../index";
import { captureRefusal } from "../internal/test/motions/captureRefusal";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import {
  motionActionContext,
} from "../internal/test/motions/motionActionContext";

describe("striking target refusal", () => {
  /**
   * Refuse a targetless staged limb strike on the public target parameter.
   *
   * Scenarios:
   *
   * 1. Knee, close and foot strikes report a parameter refusal on `at` when
   *    the target is `none`.
   */
  test("Refuse a targetless staged limb strike on the public target parameter", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const params: { at: IAutoMovieMotionTarget } = { at: { kind: "none" } };
    const context: IAutoMovieMotionHumanActionContext<typeof params> =
      motionActionContext(body, params);

    for (const [name, prepare] of [
      ["knee", () => AutoMovieMotionHumanStrike.knee(context)],
      [
        "closeStrike",
        () =>
          AutoMovieMotionHumanStrike.closeStrike({
            ...context,
            params: { ...params, technique: "horizontalElbow" },
          }),
      ],
      [
        "footStrike",
        () =>
          AutoMovieMotionHumanStrike.footStrike({
            ...context,
            params: { ...params, technique: "side" },
          }),
      ],
    ] as const) {
      const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
        AutoMovieMotionHumanRefusal,
        prepare,
      );
      assert.deepStrictEqual([refusal?.kind, refusal?.axis, refusal?.value], ["parameter", "at", "none"], `${name} requires a target`);
    }
  });
});
