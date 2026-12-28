import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { encodeWave } from "./encodeWave";
import { writeWave } from "./writeWave";

const LITTLE_ENDIAN: boolean =
  new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;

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

test("bulk-writes pcm16 and float32 samples without per-sample DataView calls on little-endian hosts", (): void => {
  const setInt16 = vi.spyOn(DataView.prototype, "setInt16");
  const setFloat32 = vi.spyOn(DataView.prototype, "setFloat32");
  try {
    for (const channelCount of [1, 2, 3]) {
      const frames: number = 16;
      const interleaved: Float32Array = Float32Array.from(
        { length: frames * channelCount },
        (_, i): number => Math.sin(i * 0.3) * 0.9,
      );
      const channels = Array.from({ length: channelCount }, (_, first) => ({
        samples: interleaved,
        first,
        step: channelCount,
      }));
      const split: Float32Array[] = Array.from({ length: channelCount }, (_, c) =>
        Float32Array.from({ length: frames }, (_, k) => interleaved[k * channelCount + c]!),
      );
      for (const format of ["pcm16", "float32"] as const) {
        setInt16.mockClear();
        setFloat32.mockClear();
        const actual: Uint8Array = writeWave(channels, frames, 48_000, format);
        if (LITTLE_ENDIAN) {
          assert.equal(setInt16.mock.calls.length, 0);
          assert.equal(setFloat32.mock.calls.length, 0);
        }
        assert.deepEqual(actual, encodeWave(split, 48_000, format));
      }
    }
  } finally {
    setInt16.mockRestore();
    setFloat32.mockRestore();
  }
});
