import { assert, test } from "../../../../../test/src/support/unit";

import type { IHumanKnot } from "./IHumanKnot";
import { joinHumanSampledKnots } from "./joinHumanSampledKnots";
import { prepareHumanLastAtOrBelow } from "./prepareHumanLastAtOrBelow";
import { splitHumanKnots } from "./splitHumanKnots";

test("splits movement at interior dwells and shares their boundary knot", () => {
  const knots: IHumanKnot[] = [
    { position: [0], dwell: 0.5 },
    { position: [1], dwell: 0 },
    { position: [2], dwell: 0.25 },
    { position: [3], dwell: 0.5 },
    { position: [4], dwell: 0.75 },
  ];
  assert.deepEqual(splitHumanKnots(knots), [
    { first: 0, last: 2 },
    { first: 2, last: 3 },
    { first: 3, last: 4 },
  ]);
  assert.deepEqual(splitHumanKnots(knots.slice(0, 1)), []);
});

test("reads the latest duplicate knot within the admitted prefix", () => {
  const at = prepareHumanLastAtOrBelow([0, 1, 1, 4, 8], 3);

  assert.deepEqual([4, 1, 0.75, -2, 8, 2, 1].map(at), [3, 2, 0, 0, 3, 2, 2]);
});

test("keeps a held knot independent of changes to an emitted sample", () => {
  const at = joinHumanSampledKnots([{ time: 2, position: [3, -4] }]);

  const sample = at(6);
  assert.deepEqual(sample, [3, -4]);
  sample[0] = 100;
  assert.deepEqual(at(1), [3, -4]);
});
