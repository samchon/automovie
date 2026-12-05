import { assert, test } from "../../../../../test/src/support/unit";
import { findRecoveryComponentRoot } from "./findRecoveryComponentRoot";

test("compresses just the admitted component path in both parent storage forms", (): void => {
  const original = [1, 2, 2, 4, 4, -1];
  for (const parent of [[...original], new Int32Array(original)]) {
    assert.equal(findRecoveryComponentRoot(parent, 0), 2);
    assert.deepStrictEqual(Array.from(parent), [2, 2, 2, 4, 4, -1]);
    assert.equal(findRecoveryComponentRoot(parent, 4), 4);
    assert.deepStrictEqual(Array.from(parent), [2, 2, 2, 4, 4, -1]);
  }
});
