import { PlaygroundPerformance } from "@automovie/gallery/compute";
import assert from "node:assert/strict";
import { test } from "vitest";

import { profileActivityFixtures } from "../../build/profileActivityFixtures";

test("fixture:climbLadderAccess prepares with default projection", () => {
  const composition = profileActivityFixtures().get("climbLadderAccess");
  assert.ok(composition, "climbLadderAccess is a profile activity fixture");
  const prepared = PlaygroundPerformance.prepare(composition);
  assert.ok(
    prepared.success,
    prepared.success ? undefined : JSON.stringify(prepared.errors),
  );
  assert.ok(prepared.value.performance.interval.end > 0);
});
