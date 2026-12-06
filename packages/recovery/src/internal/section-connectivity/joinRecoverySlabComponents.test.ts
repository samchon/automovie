import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { joinRecoverySlabComponents } from "./joinRecoverySlabComponents";

describe("joinRecoverySlabComponents", (): void => {
  test("keeps the first root on a rank tie and avoids inflating the rank of an existing component", (): void => {
    const parents: Int32Array = Int32Array.of(0, 1, 2, 3, 4);
    const ranks: Uint8Array = Uint8Array.of(0, 0, 0, 0, 0);
    joinRecoverySlabComponents(parents, ranks, 2, 1);
    assert.deepEqual([...parents], [0, 2, 2, 3, 4]);
    assert.deepEqual([...ranks], [0, 0, 1, 0, 0]);
    joinRecoverySlabComponents(parents, ranks, 4, 1);
    joinRecoverySlabComponents(parents, ranks, 2, 4);
    assert.deepEqual([...parents], [0, 2, 2, 3, 2]);
    assert.deepEqual([...ranks], [0, 0, 1, 0, 0]);
  });
});
