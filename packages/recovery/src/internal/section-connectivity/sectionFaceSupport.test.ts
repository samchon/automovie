import { assert, describe, test } from "../../../../../test/src/support/unit";
import { collectRecoveryContourFaceSupport } from "./collectRecoveryContourFaceSupport";
import { joinRecoverySlabComponents } from "./joinRecoverySlabComponents";

describe("section connectivity contributions", (): void => {
  test("unions unique incident faces from vertex and edge hits while ignoring missing incidences", (): void => {
    assert.deepEqual(
      collectRecoveryContourFaceSupport(
        [{ a: 5, b: 5 }, { a: 3, b: 6 }, { a: 9, b: 9 }],
        new Map([[5, new Set([0, 4])]]),
        new Map([["3,6", new Set([4, 8])]]),
        (a, b) => `${a},${b}`,
      ),
      new Set([0, 4, 8]),
    );
  });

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
