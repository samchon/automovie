import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { HUMAN_SAMPLED_GAP } from "./HUMAN_SAMPLED_GAP";
import { humanSampledTrajectoryClock } from "./humanSampledTrajectoryClock";

const tolerance = { kind: "absolute", absolute: 1e-4 } as const;

test("splits at each inner break and places each inner mark in its span", () => {
  assert.deepEqual(
    humanSampledTrajectoryClock({
      start: 0,
      end: 3,
      marks: [2.5, 0.9, 5, -1],
      breaks: [2.1, 7],
      tolerance,
      step: 1e-3,
    }),
    [
      [0, 0.9, 2.1],
      [2.1, 2.5, 3],
    ],
  );
});

test("merges forced seconds nearer than the gap and drops those at an end", () => {
  assert.deepEqual(
    humanSampledTrajectoryClock({
      start: 0,
      end: 2,
      marks: [1, 1 + HUMAN_SAMPLED_GAP / 2, HUMAN_SAMPLED_GAP / 2, 2 - HUMAN_SAMPLED_GAP / 2],
      tolerance,
      step: 1e-3,
    }),
    [[0, 1, 2]],
  );
});

test("holds an interval no longer than the gap at its start", () => {
  assert.deepEqual(
    humanSampledTrajectoryClock({
      start: 0,
      end: HUMAN_SAMPLED_GAP,
      marks: [HUMAN_SAMPLED_GAP / 2],
      tolerance,
      step: 1e-3,
    }),
    [[0]],
  );
});
