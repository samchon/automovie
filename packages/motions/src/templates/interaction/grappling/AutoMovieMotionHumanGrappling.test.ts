import type {
  IAutoMovieMotionHumanGrapple,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanTemplateFixture } from "../../../internal/test/motions/humanTemplateFixture";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";
import { AutoMovieMotionHumanGrappling } from "./AutoMovieMotionHumanGrappling";

/**
 * A grapple's stage divides its duration: a quarter to prepare, the accent at
 * the first quarter, a quarter on the seat, and an eighth each to come back
 * and to settle, so `settled` opens seven eighths in and the act ends at the
 * duration.
 */
test("grapple divides its duration into its stage's parts", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const params: IAutoMovieMotionHumanGrapple.IParams = {
    kind: "seoiNage",
    role: "initiator",
    partner: "b",
    duration: 2,
  };
  const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
    AutoMovieMotionHumanGrappling.grapple(fixture.context(params)),
  );
  const at = (name: string): number | undefined =>
    plan.events.find((event) => event.name === name)?.time;
  assert.equal(plan.decisive, "accent");
  assert.equal(at("accent"), 0.5);
  assert.equal(at("settled"), 1.75);
  assert.equal(plan.end, 2);
});
