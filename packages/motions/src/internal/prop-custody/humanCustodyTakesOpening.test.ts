import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";


import { humanCustodyTakesOpening } from "./humanCustodyTakesOpening";

const HAND: IAutoMovieMotionHumanPerformanceState.IGrip = { subject: "cup", side: "left", start: 0, end: 1 };

describe("humanCustodyTakesOpening", () => {
  test("lets a grip on a bone take the opening whatever is asked", () => {
    const bone = { ...HAND, bone: "spine" } as const;
    for (const [socket, hand] of [[false, false], [true, false], [false, true]] as const)
      assert.equal(humanCustodyTakesOpening(bone, socket, hand), true);
  });

  test("asks the socket question of a mounted grip and the hand question of a hand grip", () => {
    const mounted = { ...HAND, mount: { prop: "rack", point: "hook" } };
    for (const [socket, hand] of [[false, false], [true, false], [false, true], [true, true]] as const) {
      assert.equal(humanCustodyTakesOpening(mounted, socket, hand), socket, `mount ${socket} ${hand}`);
      assert.equal(humanCustodyTakesOpening(HAND, socket, hand), hand, `hand ${socket} ${hand}`);
    }
  });
});
