import assert from "node:assert/strict";
import { test } from "vitest";

import { createHumanMotionAbort } from "../human-refusal-diagnostics/createHumanMotionAbort";
import { selectPickUpApproach } from "./selectPickUpApproach";

test("the second grasp can supply the exact duration refusal registered for its group", () => {
  const short = createHumanMotionAbort({
    kind: "reach", axis: "duration", value: 0.4, group: 2,
    feasible: { kind: "range", minimum: 0.75, maximum: null, unit: "s" },
    reason: "the hand cannot arrive in time", fix: "give the action more time",
  });
  const first = { ok: false } as const;
  const second = { ok: false, fitted: { success: false, errors: [short] } } as const;
  assert.equal(selectPickUpApproach(first, second), second);
  const multiple = { ok: false, fitted: { success: false, errors: [short, short] } } as const;
  assert.equal(selectPickUpApproach(first, multiple), first);
});
