import type {
  IAutoMovieComposition,
  IAutoMovieMotionHumanPickUp,
  IAutoMovieMotionHumanPlaying,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanHandling,
} from "@automovie/motions";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { appendTakeFromPocket } from "./appendTakeFromPocket";

describe("appendTakeFromPocket", () => {
  test("appends a pickup by the authored grip and hand with zero lift", () => {
    const playing: IAutoMovieMotionHumanPlaying<IAutoMovieMotionHumanPickUp.IParams> =
      {
        name: "pickUp",
        template: AutoMovieMotionHumanHandling.pickUp,
        params: { prop: "phone", handle: "grip", hand: "right", lift: 0 },
      };
    const expected: IAutoMovieComposition = {
      type: "sequence",
      parts: [
        {
          type: "intent",
          intent: {
            subject: "performer",
            capability: "pickUp",
            parameters: { playing },
          },
        },
      ],
    };
    const chain = appendTakeFromPocket(
      AutoMovieMotionHumanChain.subject("performer"),
      "phone",
      "grip",
      "right",
    );
    assert.deepEqual(chain.node, expected);
  });
});
