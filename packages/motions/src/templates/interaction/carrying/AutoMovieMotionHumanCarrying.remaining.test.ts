import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanCarrying } from "./AutoMovieMotionHumanCarrying";
import { humanTemplateFixture } from "../../../internal/test/motions/humanTemplateFixture";
import { readMotionFinding } from "../../../internal/test/motions/readMotionFinding";

/** slideOnSurface refuses a held prop that is not in the scene. */
test("carrying slideOnSurface refuses an unstaged held prop", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanCarrying.slideOnSurface(
    fixture.context({
      prop: "missing",
      leftSite: "left",
      rightSite: "right",
      to: { x: 0.2, z: 0.7 },
      seconds: 1,
    } as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});

/** turn refuses a two-hand-held prop that is not in the scene. */
test("carrying turn refuses an unstaged held prop", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanCarrying.turn(
    fixture.context({
      prop: "missing",
      leftSite: "left",
      rightSite: "right",
      facing: 90,
      seconds: 0.8,
      hold: 0.2,
    } as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});
