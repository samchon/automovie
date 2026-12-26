import assert from "node:assert/strict";
import { test } from "vitest";

import { encodeWave } from "./encodeWave";
import { writeWave } from "./writeWave";

/**
 * A mix holds its channels in turn. The file written from it in place is the one
 * that channels split into arrays of their own give.
 */
test("writes the channels of an interleaved signal without splitting them", (): void => {
  const pcm: Float32Array = Float32Array.of(0, 0.25, -1, 0.5, -0.5, 1);
  const split: Float32Array[] = [Float32Array.of(0, 0.5), Float32Array.of(0.25, -0.5), Float32Array.of(-1, 1)];
  for (const samples of ["pcm16", "float32"] as const)
    assert.deepEqual(
      writeWave([0, 1, 2].map((first) => ({ samples: pcm, first, step: 3 })), 2, 48_000, samples),
      encodeWave(split, 48_000, samples),
    );
});
