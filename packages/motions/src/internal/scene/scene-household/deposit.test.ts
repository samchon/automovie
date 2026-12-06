import type { IAutoMovieMotionHumanPutDown } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { deposit } from "./deposit";

describe("deposit", () => {
  test("puts a prop into a receptacle's socket", () => {
    // The receptacle passes through untouched.
    const onto = { prop: "shelf" } as unknown as IAutoMovieMotionHumanPutDown.IParamsOnto;
    assert.deepEqual(deposit("cup", "left", { type: "receptacle", onto }), {
      type: "socket",
      prop: "cup",
      hand: "left",
      onto,
    });
  });

  test("puts a prop down at a marked point in the world", () => {
    const to = { x: 1, y: 0.75, z: -2 };
    assert.deepEqual(deposit("cup", "right", { type: "mark", to }), {
      type: "world",
      prop: "cup",
      hand: "right",
      to,
    });
  });
});
