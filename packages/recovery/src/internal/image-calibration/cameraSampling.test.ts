import { assert, describe, test } from "../../../../../test/src/support/unit";
import { requiredRecoveryCameraTrials } from "./requiredRecoveryCameraTrials";
import { sampleRecoveryCameraIndices } from "./sampleRecoveryCameraIndices";

describe("camera consensus sampling", (): void => {
  test("draws a stable unique sequence with a common prefix across sample sizes", (): void => {
    const sequence: number[] = sampleRecoveryCameraIndices(6, 6, 2026, 17, 0);
    const prefix: number[] = sampleRecoveryCameraIndices(6, 3, 2026, 17, 0);
    assert.deepEqual([...sequence].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5]);
    assert.deepEqual(prefix, sequence.slice(0, 3));
    assert.deepEqual(sampleRecoveryCameraIndices(1, 1, 0xffffffff, 17, 2), [0]);
    assert.throws(() => sampleRecoveryCameraIndices(3, 4, 1, 17, 0), /sample identity/u);
    assert.throws(() => sampleRecoveryCameraIndices(3, 1, 0x100000000, 17, 0), /sample identity/u);
    assert.throws(() => sampleRecoveryCameraIndices(3, 1, 1, 17, -1), /sample identity/u);
  });

  test("counts the draws needed for a unique all-inlier sample", (): void => {
    // One of the six two-element subsets succeeds. Three trials are below
    // half confidence, while four trials have failure probability (5/6)^4.
    assert.equal(requiredRecoveryCameraTrials(4, 2, 2, 0.5), 4);
    assert.equal(requiredRecoveryCameraTrials(4, 4, 2, 0.99), 1);
    assert.equal(requiredRecoveryCameraTrials(4, 1, 2, 0.5), Infinity);
    assert.throws(() => requiredRecoveryCameraTrials(4, 5, 2, 0.5), /counts and confidence/u);
    assert.throws(() => requiredRecoveryCameraTrials(4, 2, 2, 1), /counts and confidence/u);
  });
});
