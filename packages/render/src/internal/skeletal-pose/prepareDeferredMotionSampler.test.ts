import type { IAutoMovieMotion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareDeferredMotionSampler } from "./prepareDeferredMotionSampler";

type Sampler = ReturnType<typeof prepareDeferredMotionSampler>;

/** A motion without keyframes, which the engine refuses to prepare. */
function empty(id: string): IAutoMovieMotion {
  return { id, skeleton: "rig", duration: 1, loop: "none", keyframes: [] };
}

/** The error a call throws; it fails when the call returns. */
function thrown(call: () => unknown): unknown {
  try {
    call();
  } catch (error) {
    return error;
  }
  return assert.fail("the call returned");
}

describe("prepareDeferredMotionSampler", (): void => {
  test("defers a preparation refusal to every sample, the same error each time", (): void => {
    const sample: Sampler = prepareDeferredMotionSampler(empty("wave"));
    const first: unknown = thrown((): unknown => sample(0));
    assert.ok(first instanceof Error);
    assert.match(first.message, /motion "wave" must have keyframes to sample/);
    assert.equal(thrown((): unknown => sample(1)), first);
  });

  test("keeps each reader's own refusal", (): void => {
    const wave: Sampler = prepareDeferredMotionSampler(empty("wave"));
    const bow: Sampler = prepareDeferredMotionSampler(empty("bow"));
    const waved: unknown = thrown((): unknown => wave(0));
    const bowed: unknown = thrown((): unknown => bow(0));
    assert.notEqual(waved, bowed);
    assert.ok(bowed instanceof Error && /motion "bow"/.test(bowed.message));
  });
});
