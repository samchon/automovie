import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareStepped } from "./prepareStepped";

test("reads a strike as stepped exactly when the walk landed then", () => {
  const stepped: ReturnType<typeof prepareStepped> = prepareStepped([0.4, 0.9, 1.5]);
  for (const on of [0.4, 0.9, 1.5]) {
    assert.equal(stepped("left", on), true);
    assert.equal(stepped("right", on), true);
  }
  for (const on of [0, 0.5, 0.9000000000000001, 2])
    assert.equal(stepped("left", on), false);
});

test("reads no strike as stepped on a walk that never landed", () => {
  assert.equal(prepareStepped([])("left", 0), false);
});
