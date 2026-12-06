import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sameCoverage } from "./sameCoverage";
import { sharesSample } from "./sharesSample";

const finding: IAutoMovieInspectionDiagnostics.IFinding = {
  check: "collision",
  key: "a|b",
  code: "collision/penetration",
  paths: ["a", "b"],
  category: "error",
  confidence: "confirmed",
  message: "a enters b",
  witness: {},
};
const checked: IAutoMovieInspectionDiagnostics.ICoverage = { check: "collision", key: "a|b", required: true, success: true };

function range(first: number, last: number): IAutoMovieInspectionDiagnostics.ICoverageRange {
  return { scope: "film", first: { filmTime: first }, last: { filmTime: last }, samples: 2, coverage: checked };
}
function episode(first: number, last: number): IAutoMovieInspectionDiagnostics.IEpisode {
  const observation: IAutoMovieInspectionDiagnostics.IObservation = { time: { filmTime: first }, finding };
  return { scope: "film", first: observation, worst: observation, last: { filmTime: last }, samples: 2 };
}

test("an episode shares a sample with a range whose span it meets, ends included", () => {
  assert.equal(sharesSample(range(1, 2), episode(0, 1)), true);
  assert.equal(sharesSample(range(1, 2), episode(2, 3)), true);
  assert.equal(sharesSample(range(1, 2), episode(1.2, 1.8)), true);
});

test("an episode wholly before or after the range shares no sample", () => {
  assert.equal(sharesSample(range(1, 2), episode(0, 0.5)), false);
  assert.equal(sharesSample(range(1, 2), episode(2.5, 3)), false);
});

test("coverage is the same when obligation, outcome, basis, paths and refusal reason match", () => {
  assert.equal(sameCoverage(checked, { ...checked, key: "other" }), true);
  assert.equal(sameCoverage(checked, { ...checked, required: false }), false);
  assert.equal(sameCoverage(checked, { ...checked, basis: "swept" }), false);
  assert.equal(sameCoverage({ ...checked, paths: ["a"] }, { ...checked, paths: ["a"] }), true);
  assert.equal(sameCoverage({ ...checked, paths: ["a"] }, { ...checked, paths: ["b"] }), false);
  assert.equal(sameCoverage({ ...checked, paths: ["a"] }, checked), false);
  const deferred: IAutoMovieInspectionDiagnostics.ICoverage = { check: "collision", key: "a|b", required: true, success: false, type: "deferred", reason: "budget" };
  assert.equal(sameCoverage(checked, deferred), false);
  assert.equal(sameCoverage(deferred, { ...deferred }), true);
  assert.equal(sameCoverage(deferred, { ...deferred, reason: "skinned" }), false);
  assert.equal(sameCoverage(deferred, { ...deferred, type: "unsupported" }), false);
});
