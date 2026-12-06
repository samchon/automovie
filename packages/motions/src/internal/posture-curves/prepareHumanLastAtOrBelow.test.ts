import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanLastAtOrBelow } from "./prepareHumanLastAtOrBelow";

test("reads the latest duplicate knot within the admitted prefix", () => {
  const at: (x: number) => number = prepareHumanLastAtOrBelow([0, 1, 1, 4, 8], 3);

  assert.deepEqual([4, 1, 0.75, -2, 8, 2, 1].map(at), [3, 2, 0, 0, 3, 2, 2]);
});
