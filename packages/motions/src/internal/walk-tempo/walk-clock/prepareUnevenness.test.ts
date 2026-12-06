import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieRandom,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareUnevenness } from "./prepareUnevenness";

/**
 * A stream whose pairs give known Box-Muller draws: indices 0 and 1 give
 * sqrt(-2 ln e^-0.5) cos 0 = 1; indices 2 and 3 give sqrt(-2 ln e^-2) cos pi = -2.
 */
const FLOATS: readonly number[] = [Math.exp(-0.5), 0, Math.exp(-2), 0.5];

function context(
  timing: number,
  streams: string[],
): Pick<IAutoMovieMotionHumanActionContext, "random" | "skill"> {
  return {
    skill: { axes: { timing } },
    random: (stream: string): IAutoMovieRandom => {
      streams.push(stream);
      return { float: (index: number): number => FLOATS[index]! } as IAutoMovieRandom;
    },
  } as unknown as Pick<IAutoMovieMotionHumanActionContext, "random" | "skill">;
}

const GAIT = {} as IAutoMovieMotionHumanWalkGait;

describe("prepareUnevenness", () => {
  test("spreads a novice's steps by sqrt 2 times 30 ms per standard draw", () => {
    const streams: string[] = [];
    const draw = prepareUnevenness(context(0, streams), GAIT);
    assert.ok(Math.abs(draw(0) - Math.SQRT2 * 0.03) <= 1e-15);
    assert.ok(Math.abs(draw(1) + 2 * Math.SQRT2 * 0.03) <= 1e-15);
    assert.deepEqual(streams, ["stride"]);
  });

  test("narrows to 10 ms for an elite and scales by the gait's unevenness", () => {
    const uneven = { unevenness: 2 } as IAutoMovieMotionHumanWalkGait;
    assert.ok(Math.abs(prepareUnevenness(context(1, []), GAIT)(0) - Math.SQRT2 * 0.01) <= 1e-15);
    assert.ok(
      Math.abs(prepareUnevenness(context(1, []), uneven)(0) - 2 * Math.SQRT2 * 0.01) <= 1e-15,
    );
  });

  test("steps evenly where the gait has no unevenness", () => {
    const even = { unevenness: 0 } as IAutoMovieMotionHumanWalkGait;
    assert.equal(Math.abs(prepareUnevenness(context(0, []), even)(1)), 0);
  });
});
