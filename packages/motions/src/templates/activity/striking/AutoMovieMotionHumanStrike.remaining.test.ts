import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanFencing } from "./AutoMovieMotionHumanFencing";
import { AutoMovieMotionHumanStrike } from "./AutoMovieMotionHumanStrike";
import { humanTemplateFixture } from "../../../internal/test/motions/humanTemplateFixture";
import { readMotionFinding } from "../../../internal/test/motions/readMotionFinding";

/** Fencing cut refuses a blade that the performer does not hold. */
test("fencing cut refuses an unheld blade before cutting at the target", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const target = {
    type: "world" as const,
    transform: {
      position: { x: 0, y: 1.1, z: 0.5 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
  const result = AutoMovieMotionHumanFencing.cut(
    fixture.context({ blade: "sword", target } as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});

/** closeStrike refuses a named target person who is not in the scene. */
test("strike closeStrike refuses a missing target person", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanStrike.closeStrike(
    fixture.context({
      technique: "horizontalElbow",
      at: { kind: "person", subject: "nobody" },
    } as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});

/** defend refuses a strike anchor that names no performed attack. */
test("strike defend refuses an unknown strike anchor", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanStrike.defend(
    fixture.context({ kind: "cover", against: "jab" } as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});

/** taken refuses a parry anchor that names no performed parry. */
test("strike taken refuses an unknown parry anchor", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanStrike.taken(
    fixture.context({ against: "parried", until: "end" } as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});
