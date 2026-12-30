import { AutoMovieArchetypeUnderwear } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { finishPerson } from "../people/finishPerson";
import { failureLine } from "./siteFailure";

test("uncovered regions in a compiler scene block publication and each identify the failed coverage check", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const scene = compiler.model.product({
      type: "dressing", id: "missing-cloth",
      wearer: {
        type: "surface", positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], indices: [0, 1, 2], joints: {},
      },
      layers: [],
      coverage: AutoMovieArchetypeUnderwear.COVERAGE,
    }, { type: "scene" });
    assert.equal(scene.success, false);
    const result = finishPerson("sample", [], scene, () => assert.fail("painted an uncovered surface"));
    assert.ok("stage" in result);
    assert.equal(result.value, null);
    assert.equal(result.stage, "scene");
    const regions = result.errors.filter(({ path }) => path.startsWith("$.coverage.regions["));
    assert.deepEqual(regions.map(({ path }) => path), ["$.coverage.regions[0]", "$.coverage.regions[1]"]);
    for (const findings of [result.errors, ...regions.map((region) => [region])])
      assert.equal(failureLine({ type: "person", index: 0, stage: "scene", findings }),
        "Cast member 1 was omitted at scene (coverage)");
  } finally {
    compiler.close();
  }
});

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
