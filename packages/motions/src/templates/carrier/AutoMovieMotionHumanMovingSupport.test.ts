import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanMovingSupport } from "./AutoMovieMotionHumanMovingSupport";
import { humanTemplateFixture } from "../../internal/test/motions/humanTemplateFixture";
import { readMotionFinding } from "../../internal/test/motions/readMotionFinding";

const SITE = (entity: string, site: string) => ({ type: "site" as const, entity, site });

/** ride refuses a moving carrier whose deck is not staged. */
test("moving support ride refuses an unstaged moving deck", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanMovingSupport.ride(
    fixture.context({ carrier: "deck", duration: 1.5 }),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});

/** supportTransfer refuses destination deck plants that are not staged. */
test("moving support supportTransfer refuses an unstaged destination deck", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  assert.throws(
    () => AutoMovieMotionHumanMovingSupport.supportTransfer(
      fixture.context({
        approach: 0.2,
        transfer: 0.2,
        settle: 0.2,
        lead: "left",
        onto: {
          left: SITE("deck", "leftFoot"),
          right: SITE("deck", "rightFoot"),
        },
      } as never),
    ),
    /no prop named deck/,
  );
});
