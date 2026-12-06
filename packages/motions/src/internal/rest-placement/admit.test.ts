import type { IAutoMovieMotionHumanRest } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admit } from "./admit";

describe("admit", (): void => {
  const refused = (
    left: IAutoMovieMotionHumanRest.Place,
    right: IAutoMovieMotionHumanRest.Place,
  ): unknown => {
    try {
      admit(left, right);
      return undefined;
    } catch (error: unknown) {
      return error instanceof AutoMovieMotionHumanRefusal
        ? [error.axis, error.value]
        : error;
    }
  };

  test("admits independent places and a both-hands place named for both", (): void => {
    for (const [left, right] of [
      ["side", "pocket"],
      ["hip", "hip"],
      ["crossed", "crossed"],
      ["claspedBehind", "claspedBehind"],
      ["chinRest", "elbowSupport"],
      ["elbowSupport", "chinRest"],
    ] as const)
      assert.equal(refused(left, right), undefined, `${left} ${right}`);
  });

  test("refuses a both-hands place named for one hand, naming that place", (): void => {
    assert.deepEqual(refused("crossed", "side"), ["rest", "crossed"]);
    assert.deepEqual(refused("hip", "behindHead"), ["rest", "behindHead"]);
    assert.deepEqual(refused("claspedFront", "claspedBehind"), ["rest", "claspedFront"]);
  });

  test("refuses an elbow support whose other hand is not under the chin", (): void => {
    assert.deepEqual(refused("elbowSupport", "side"), ["rest", "elbowSupport"]);
    assert.deepEqual(refused("pocket", "elbowSupport"), ["rest", "elbowSupport"]);
    assert.deepEqual(refused("elbowSupport", "elbowSupport"), ["rest", "elbowSupport"]);
  });
});
