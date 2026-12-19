import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanHostage } from "./AutoMovieMotionHumanHostage";
import { humanTemplateFixture } from "../../../internal/test/motions/humanTemplateFixture";
import { readMotionFinding } from "../../../internal/test/motions/readMotionFinding";

/** disarm refuses a weapon and armed partner that are not staged. */
test("hostage disarm refuses an unstaged weapon and armed partner", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanHostage.disarm(
    fixture.context({
      partner: "b",
      prop: "knife",
      kind: "knife",
      armed: "right",
    } as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});

/** yieldWeapon refuses a disarm anchor that names no performed disarm. */
test("hostage yieldWeapon refuses an unknown disarm anchor", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanHostage.yieldWeapon(
    fixture.context({ of: "disarm", prop: "knife" } as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});

/** hold refuses a hostage partner who is not in the scene. */
test("hostage hold refuses a missing hostage partner", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanHostage.hold(
    fixture.context({ partner: "missing", arm: "right" } as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});

/** held refuses a holder anchor that names no performed hold. */
test("hostage held refuses an unknown holder anchor", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanHostage.held(
    fixture.context({ partner: "holder", of: "hold" } as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});
