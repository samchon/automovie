import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { reachSide } from "./reachSide";

describe("reachSide", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  function at(x: number): IAutoMovieMotionFrameTarget {
    return {
      type: "world",
      transform: {
        position: prepareHumanFramePoint({
          origin: context.entry.posture.root,
          yaw: context.entry.posture.yaw,
        })({ x, y: 1.1, z: 0.3 }),
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
  }
  function pick(
    target: IAutoMovieMotionFrameTarget,
    leftTarget?: IAutoMovieMotionFrameTarget,
  ): AutoMovieHumanSide {
    return requireMotionValue(
      reachSide(context, {
        goal: { effector: { type: "hand", side: "right", surface: "palm" }, target },
        ...(leftTarget === undefined ? {} : { leftTarget }),
      }),
    );
  }

  test("the hand on a target's side takes it, also far past both arms", () => {
    for (const x of [0.1, 0.4, 3]) {
      assert.equal(pick(at(x)), "left");
      assert.equal(pick(at(-x)), "right");
    }
  });

  test("a left hand with its own nearer target goes before the right", () => {
    assert.equal(pick(at(-1), at(0.2)), "left");
    assert.equal(pick(at(-0.2), at(1)), "right");
  });
});
