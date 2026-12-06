import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { encodeWavPcm16 } from "./encodeWavPcm16";

describe("encodeWavPcm16", (): void => {
  test("writes a canonical stereo PCM16 header and interleaves both channels", (): void => {
    const bytes: Uint8Array = encodeWavPcm16(
      new Float32Array([0, 0.5, -1, 1]),
      new Float32Array([0, -0.5, -1, 0.25]),
      48_000,
    );
    const view: DataView = new DataView(bytes.buffer);
    const tag = (at: number): string => String.fromCharCode(...bytes.subarray(at, at + 4));
    assert.deepEqual([tag(0), tag(8), tag(12), tag(36)], ["RIFF", "WAVE", "fmt ", "data"]);
    assert.deepEqual(
      [bytes.length, view.getUint32(4, true), view.getUint16(20, true), view.getUint16(22, true)],
      [44 + 16, 44 + 16 - 8, 1, 2],
    );
    assert.deepEqual(
      [view.getUint32(24, true), view.getUint32(28, true), view.getUint16(32, true), view.getUint16(34, true), view.getUint32(40, true)],
      [48_000, 192_000, 4, 16, 16],
    );
    // Nonnegative samples scale by 32767, negative ones by 32768.
    const samples: number[] = Array.from({ length: 8 }, (_: unknown, k: number): number => view.getInt16(44 + 2 * k, true));
    assert.deepEqual(samples, [0, 0, 16384, -16384, -32768, -32768, 32767, 8192]);
  });

  test("encodes the largest byte rate a RIFF header holds without truncation", (): void => {
    const one: Float32Array = new Float32Array([0]);
    const view: DataView = new DataView(encodeWavPcm16(one, one, 0x3fffffff).buffer);
    assert.deepEqual([view.getUint32(24, true), view.getUint32(28, true)], [0x3fffffff, 0xfffffffc]);
  });

  test("refuses an empty or mismatched signal, a rate RIFF cannot hold and an amplitude past full scale", (): void => {
    const one: Float32Array = new Float32Array([0]);
    const cases: readonly (readonly [Float32Array, Float32Array, number])[] = [
      [new Float32Array(0), new Float32Array(0), 48_000],
      [one, new Float32Array(2), 48_000],
      [one, one, 0],
      [one, one, 0x40000000],
      [one, one, Number.MAX_SAFE_INTEGER + 1],
    ];
    for (const [left, right, rate] of cases)
      assert.throws((): unknown => encodeWavPcm16(left, right, rate), { message: "Invalid stereo PCM length or rate" }, String(rate));
    assert.throws(
      (): unknown => encodeWavPcm16(one, new Float32Array([-1.5]), 48_000),
      { message: "PCM amplitude -1.5 at frame 0, channel 1" },
    );
  });
});
