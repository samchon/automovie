import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { sampleRecoveryCameraIndices } from "./sampleRecoveryCameraIndices";

describe("sampleRecoveryCameraIndices", (): void => {
  test("a three-point fit needs no population-sized array", () => {
    const population = 0x100000000;
    const points = sampleRecoveryCameraIndices(population, 3, 401, 9, 2);
    assert.equal(new Set(points).size, 3);
    for (const point of points) assert.ok(point >= 0 && point < population);
    assert.deepEqual(sampleRecoveryCameraIndices(population, 2, 401, 9, 2), points.slice(0, 2));
  });

  test("draws a stable unique sequence with a common prefix across sample sizes", (): void => {
    const sequence: number[] = sampleRecoveryCameraIndices(6, 6, 2026, 17, 0);
    const prefix: number[] = sampleRecoveryCameraIndices(6, 3, 2026, 17, 0);
    assert.deepEqual([...sequence].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5]);
    assert.deepEqual(prefix, sequence.slice(0, 3));
    assert.deepEqual(sampleRecoveryCameraIndices(1, 1, 0xffffffff, 17, 2), [0]);
  });

  test("draws a repeatable subset without replacement", (): void => {
    const drawn: number[] = sampleRecoveryCameraIndices(20, 4, 7, 1, 3);
    assert.equal(drawn.length, 4);
    assert.equal(new Set(drawn).size, 4);
    assert.ok(drawn.every((index: number): boolean => index >= 0 && index < 20));
    assert.deepEqual(sampleRecoveryCameraIndices(20, 4, 7, 1, 3), drawn, "reproducible");
    assert.deepEqual(sampleRecoveryCameraIndices(5, 5, 7, 1, 3).sort((a, b) => a - b), [0, 1, 2, 3, 4]);
  });

  test("refuses an oversized sample, a seed beyond 32 bits, a negative trial, and non-integer or NaN identities", (): void => {
    assert.throws(() => sampleRecoveryCameraIndices(3, 4, 1, 17, 0), /sample identity/u);
    assert.throws(() => sampleRecoveryCameraIndices(3, 1, 0x100000000, 17, 0), /sample identity/u);
    assert.throws(() => sampleRecoveryCameraIndices(3, 1, 1, 17, -1), /sample identity/u);
    assert.throws(() => sampleRecoveryCameraIndices(Number.NaN, 1, 1, 17, 0), /sample identity/u);
    assert.throws(() => sampleRecoveryCameraIndices(3, Number.NaN, 1, 17, 0), /sample identity/u);
    assert.throws(() => sampleRecoveryCameraIndices(3, 1, Number.NaN, 17, 0), /sample identity/u);
    assert.throws(() => sampleRecoveryCameraIndices(3, 1, 1, Number.NaN, 0), /sample identity/u);
    assert.throws(() => sampleRecoveryCameraIndices(3, 1, 1, 17, Number.NaN), /sample identity/u);
  });
});
