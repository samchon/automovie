import type {
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanTouch,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanTemplateFixture } from "../../../internal/test/motions/humanTemplateFixture";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";
import { AutoMovieMotionHumanTouch } from "./AutoMovieMotionHumanTouch";

/**
 * A timed touch strokes its count of strokes, each the kind's seconds long:
 * two pats of 0.4 s each run 0.8 s from `ready` to `strokeEnd`.
 */
test("touch strokes its count of the kind's strokes", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const params: IAutoMovieMotionHumanTouch.IParams = {
    target: { kind: "person", subject: "b", region: "sternum" },
    kind: "pat",
    count: 2,
  };
  const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
    AutoMovieMotionHumanTouch.touch(fixture.context(params)),
  );
  const at = (name: string): number => {
    const time: number | undefined = plan.events.find(
      (event) => event.name === name,
    )?.time;
    assert.ok(time !== undefined, `the touch publishes ${name}`);
    return time;
  };
  assert.ok(Math.abs(at("strokeEnd") - at("ready") - 0.8) < 1e-9);
});
