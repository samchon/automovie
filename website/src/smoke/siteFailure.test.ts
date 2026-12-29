import assert from "node:assert/strict";
import { test } from "vitest";

import { failureLine } from "./siteFailure";

test("a cast omission identifies failed clothing checks without copying diagnostics or treating warnings as errors", () => {
  const person = { type: "person", index: 0, stage: "scene" } as const;
  const coverage = { severity: "error", path: "$.coverage", reason: "private body measurement" } as const;
  const cut = { ...coverage, path: "$.layers[1].garment.measures.shoulderToShoulder" };
  const layer = { ...coverage, path: "$.layers[1]" };
  const warning = { ...cut, severity: "warning" } as const;
  const unrelated = { ...coverage, path: "$.coverageExtra\n- private" };
  const prefix = "Cast member 1 was omitted at scene";
  assert.equal(failureLine({ ...person, findings: [warning, unrelated] }), prefix);
  assert.equal(failureLine({ ...person, findings: [warning, coverage] }), prefix + " (coverage)");
  assert.equal(failureLine({ ...person, findings: [cut, coverage, cut] }), prefix + " (coverage, garment cut)");
  assert.equal(failureLine({ ...person, findings: [layer, layer, coverage] }), prefix + " (coverage, layer)");
  assert.equal(failureLine({ ...person, stage: "appearance", findings: [coverage] }),
    "Cast member 1 was omitted at appearance");
});
