import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { encodeWave } from "./encodeWave";

describe("encodeWave", (): void => {
  test("writes a canonical stereo PCM16 header and interleaves both channels", (): void => {
    const bytes: Uint8Array = encodeWave(
      [new Float32Array([0, 0.5, -1, 1]), new Float32Array([0, -0.5, -1, 0.25])],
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

  test("writes the extensible header of PCM for more than two channels and the plain one for a single channel", (): void => {
    const three: Uint8Array = encodeWave([0.5, -0.5, 1].map((value): Float32Array => Float32Array.of(value, 0)), 48_000);
    const view: DataView = new DataView(three.buffer);
    assert.deepEqual(
      [three.length, view.getUint32(4, true), view.getUint32(16, true), view.getUint16(20, true), view.getUint16(22, true), view.getUint32(28, true), view.getUint16(32, true)],
      [68 + 12, 72, 40, 0xfffe, 3, 288_000, 6],
    );
    // 22 more bytes, 16 valid bits, no named places, and KSDATAFORMAT_SUBTYPE_PCM.
    assert.deepEqual([view.getUint16(36, true), view.getUint16(38, true), view.getUint32(40, true)], [22, 16, 0]);
    assert.equal(Buffer.from(three.subarray(44, 60)).toString("hex"), "0100000000001000800000aa00389b71");
    assert.deepEqual([String.fromCharCode(...three.subarray(60, 64)), view.getUint32(64, true)], ["data", 12]);
    assert.deepEqual(Array.from({ length: 6 }, (_, k): number => view.getInt16(68 + 2 * k, true)), [16384, -16384, 32767, 0, 0, 0]);
    const mono: DataView = new DataView(encodeWave([Float32Array.of(1)], 8000).buffer);
    assert.deepEqual([mono.byteLength, mono.getUint16(20, true), mono.getUint16(22, true), mono.getUint32(28, true)], [46, 1, 1, 16_000]);
  });

  test("keeps floating point samples, behind the length their format asks for", (): void => {
    for (const count of [2, 3]) {
      const bytes: Uint8Array = encodeWave(Array.from({ length: count }, (): Float32Array => Float32Array.of(0.1, -1)), 48_000, "float32");
      const view: DataView = new DataView(bytes.buffer);
      const format: number = count === 2 ? 18 : 40;
      assert.deepEqual([view.getUint32(16, true), view.getUint16(20, true), view.getUint16(32, true), view.getUint16(34, true)], [format, count === 2 ? 3 : 0xfffe, 4 * count, 32]);
      if (count === 3) assert.equal(view.getUint16(44, true), 3);
      assert.deepEqual([String.fromCharCode(...bytes.subarray(20 + format, 24 + format)), view.getUint32(28 + format, true)], ["fact", 2]);
      assert.deepEqual([view.getUint32(36 + format, true), bytes.length], [8 * count, 40 + format + 8 * count]);
      assert.deepEqual([view.getFloat32(40 + format, true), view.getFloat32(40 + format + 4 * count, true)], [Math.fround(0.1), -1]);
    }
  });

  test("encodes the largest byte rate a RIFF header holds without truncation", (): void => {
    const one: Float32Array = new Float32Array([0]);
    const view: DataView = new DataView(encodeWave([one, one], 0x3fffffff).buffer);
    assert.deepEqual([view.getUint32(24, true), view.getUint32(28, true)], [0x3fffffff, 0xfffffffc]);
  });

  test("refuses an empty or mismatched signal, a rate RIFF cannot hold and an amplitude past full scale", (): void => {
    const one: Float32Array = new Float32Array([0]);
    const cases: readonly (readonly [Float32Array, Float32Array, number])[] = [
      [new Float32Array(0), new Float32Array(0), 48_000],
      [one, new Float32Array(2), 48_000],
      [one, one, 0],
      // The header holds whole rates, so this one would name 176,403 bytes a
      // second for 44,100 samples of four bytes.
      [one, one, 44_100.75],
      [one, one, 0x40000000],
      [one, one, Number.MAX_SAFE_INTEGER + 1],
    ];
    for (const [left, right, rate] of cases)
      assert.throws((): unknown => encodeWave([left, right], rate), { message: "Invalid stereo PCM length or rate" }, String(rate));
    assert.throws(
      (): unknown => encodeWave([one, new Float32Array([-1.5])], 48_000),
      { message: "PCM amplitude -1.5 at frame 0, channel 1" },
    );
  });
});
