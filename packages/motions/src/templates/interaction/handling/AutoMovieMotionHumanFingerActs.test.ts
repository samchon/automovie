import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanFingerActs } from "./AutoMovieMotionHumanFingerActs";
import { humanTemplateFixture } from "../../../internal/test/motions/humanTemplateFixture";
import { readMotionFinding } from "../../../internal/test/motions/readMotionFinding";

/** text refuses taps whose touchscreen prop and key sites are not staged. */
test("finger acts text refuses taps on an unstaged touchscreen", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanFingerActs.text(
    fixture.context({
      taps: [
        {
          side: "left",
          key: { type: "site", entity: "phone", site: "keyA" },
          approach: 0.1,
          dwell: 0.05,
          lift: 0.05,
        },
        {
          side: "right",
          key: { type: "site", entity: "phone", site: "keyB" },
          approach: 0.1,
          dwell: 0.05,
          lift: 0.05,
        },
      ],
      settle: 0.2,
    } as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});
