import { nclose } from "@automovie/config";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { pickUpCurveSpeed } from "./pickUpCurveSpeed";
import { preparePickUpBend } from "./preparePickUpBend";
import { preparePickUpProbeChannel } from "./preparePickUpProbeChannel";

test("one speed evaluation covers identical offsets and duplicate constraints until a reset", (): void => {
  const source: IAutoMovieMotionHumanPreparedCurve = {
    times: [0, 1], degree: 0, width: 1, coefficients: [0],
  };
  const channel: ReturnType<typeof preparePickUpProbeChannel> =
    preparePickUpProbeChannel(preparePickUpBend(source, 0, 0.5, 1, true));
  let calls: number = 0;
  function measure(curve: IAutoMovieMotionHumanPreparedCurve): number {
    ++calls;
    return pickUpCurveSpeed(curve, 0, 1);
  }
  assert.ok(nclose(channel.excess([1]), 0, 0));
  assert.equal(calls, 0);
  const offset: number[] = [1];
  for (let i: number = 0; i < 14; ++i) {
    channel.observe(measure);
    // The unit minimum-jerk pulse has peak rate 1.875 in each half second.
    assert.ok(nclose(channel.excess(i === 0 ? offset : [1]), 3.75, 1e-12));
  }
  assert.equal(calls, 1);
  offset[0] = 2;
  assert.ok(nclose(channel.excess(offset), 7.5, 1e-12));
  assert.equal(calls, 2);
  assert.ok(nclose(channel.excess([0]), 0, 0));
  assert.ok(nclose(channel.excess([-0]), 0, 0));
  assert.equal(calls, 4);
  channel.clear();
  assert.ok(nclose(channel.excess([1]), 0, 0));
  assert.equal(calls, 4);
  channel.observe(measure);
  assert.ok(nclose(channel.excess([1]), 3.75, 1e-12));
  assert.equal(calls, 5);
});
