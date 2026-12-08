import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanTouch } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanPerformance } from "../../../perform/AutoMovieMotionHumanPerformance";
import { AutoMovieMotionHumanTouch } from "../../../touch/AutoMovieMotionHumanTouch";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";

describe("act", async () => {
  const body = await humanFixtureBody("m-average");

  function perform(params: IAutoMovieMotionHumanTouch.IParams): void {
    new AutoMovieMotionHumanPerformance({
      seed: "own-arm",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "touch",
        template: AutoMovieMotionHumanTouch.touch,
        params,
      }).node,
    });
  }

  test("refuses the hand of the arm its region lies on", () => {
    assert.throws(
      () =>
        perform({
          target: { kind: "self", region: "forearmLeft" },
          hand: "left",
          kind: "rub",
          count: 1,
        }),
      (error: Error): boolean =>
        error.name === "HumanRefusal" &&
        /the left hand cannot touch the forearmLeft on its own arm/.test(
          error.message,
        ),
    );
  });
});
