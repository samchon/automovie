import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { findRecoveryComponentRoot } from "./findRecoveryComponentRoot";

describe("findRecoveryComponentRoot", (): void => {
  test("compresses just the admitted component path in both parent storage forms", (): void => {
    const original: number[] = [1, 2, 2, 4, 4, -1];
    for (const parent of [[...original], new Int32Array(original)]) {
      assert.equal(findRecoveryComponentRoot(parent, 0), 2);
      assert.deepStrictEqual(Array.from(parent), [2, 2, 2, 4, 4, -1]);
      assert.equal(findRecoveryComponentRoot(parent, 4), 4);
      assert.deepStrictEqual(Array.from(parent), [2, 2, 2, 4, 4, -1]);
    }
  });

  test("bounds repeat and reverse component queries after the first path compression", (): void => {
    const length: number = 128;
    const root: number = length - 1;
    const attachedRoot: number = length;
    const parent: number[] = new Array<number>(length + 1);
    let reads: number = 0;
    for (let slot: number = 0; slot <= attachedRoot; slot++) {
      let address: number = slot < root ? slot + 1 : slot;
      Object.defineProperty(parent, slot, {
        get(): number {
          reads++;
          return address;
        },
        set(value: number): void {
          address = value;
        },
      });
    }

    assert.equal(findRecoveryComponentRoot(parent, 0), root);
    const preparedReads: number = reads;
    const requested: number[] = [length - 3, 0, 64, 1, 0];
    for (const slot of requested) assert.equal(findRecoveryComponentRoot(parent, slot), root);

    // A discovered child has a single edge left to follow. Allow six accesses
    // for its lookup, compression check, and root confirmation.
    const repeatedReads: number = reads - preparedReads;
    assert.ok(repeatedReads <= 6 * requested.length, `prepared component queries read ${repeatedReads} parent slots`);

    parent[root] = attachedRoot;
    assert.equal(findRecoveryComponentRoot(parent, 0), attachedRoot);
    assert.equal(findRecoveryComponentRoot(parent, 64), attachedRoot);
  });
});
