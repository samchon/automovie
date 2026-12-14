import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSword,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { humanSwordTimingTimed } from "./humanSwordTimingTimed";

test("a short stroke keeps the moving phase minimum before jitter", async () => {
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSword.IAttack> =
    motionActionContext(await humanFixtureBody("m-average"), {});
  function duration(
    length: number,
    params: IAutoMovieMotionHumanSword.IAttack = {},
  ): number {
    const clock: IAutoMovieMotionClock = requireMotionValue(
      humanSwordTimingTimed({ ...context, params }, length, 1.875, 0, 0, 0, 0.1),
    );
    return clock.time("stroke") - clock.time("strokeStart");
  }
  // At a peak speed of 1.875 m/s the nominal seconds equal the metres.
  const minimum: number = duration(0.08);
  assert.ok(minimum > 0);
  assert.equal(duration(0.0005), minimum);
  assert.ok(duration(0.4) > minimum);
  assert.equal(duration(0), 0);
  assert.ok(duration(0.0005, {
    target: { kind: "point", frame: "world", at: { x: 0, y: 1, z: 1 } },
  }) < minimum);
});
