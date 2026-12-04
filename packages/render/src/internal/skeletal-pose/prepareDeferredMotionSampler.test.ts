import type { IAutoMovieMotion } from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { prepareDeferredMotionSampler } from "./prepareDeferredMotionSampler";

test("each reader preserves its own preparation error until and across sampling", () => {
  const refusal = [new Error("first read"), new Error("second read")];
  let preparations = 0;
  const motion = Object.defineProperty({} as IAutoMovieMotion, "skeleton", {
    get() {
      throw refusal[preparations++];
    },
  });

  const first = prepareDeferredMotionSampler(motion);
  const second = prepareDeferredMotionSampler(motion);
  assert.notEqual(first, second);
  assert.equal(preparations, 2);
  assert.throws(() => first(0), (error) => error === refusal[0]);
  assert.throws(() => first(1), (error) => error === refusal[0]);
  assert.throws(() => second(0), (error) => error === refusal[1]);
  assert.equal(preparations, 2);
});
