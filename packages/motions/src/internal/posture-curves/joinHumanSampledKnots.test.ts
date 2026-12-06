import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { joinHumanSampledKnots } from "./joinHumanSampledKnots";
import { HUMAN_SAMPLED_GAP } from "./sampling/HUMAN_SAMPLED_GAP";

test("keeps a held knot independent of changes to an emitted sample", () => {
  const at: (t: number) => number[] = joinHumanSampledKnots([{ time: 2, position: [3, -4] }]);

  const sample: number[] = at(6);
  assert.deepEqual(sample, [3, -4]);
  sample[0] = 100;
  assert.deepEqual(at(1), [3, -4]);
});

test("drops a knot within the gap of the one before", () => {
  const near: (t: number) => number[] = joinHumanSampledKnots([
    { time: 0, position: [0] },
    { time: HUMAN_SAMPLED_GAP / 2, position: [0] },
    { time: 1, position: [1] },
  ]);
  const plain: (t: number) => number[] = joinHumanSampledKnots([
    { time: 0, position: [0] },
    { time: 1, position: [1] },
  ]);
  for (const t of [0.25, 0.5, 0.75])
    assert.ok(Math.abs(near(t)[0]! - plain(t)[0]!) <= 1e-9);
});

test("holds a lone knot at every second", () => {
  const one: (t: number) => number[] = joinHumanSampledKnots([{ time: 1, position: [7, 8] }]);
  assert.deepEqual([one(0), one(5)], [[7, 8], [7, 8]]);
});
