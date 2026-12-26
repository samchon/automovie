import assert from "node:assert/strict";
import { test } from "vitest";

import { decodeSrgb } from "./decodeSrgb";
import { encodeSrgb } from "./encodeSrgb";
import { prepareSrgbByte } from "./prepareSrgbByte";

test("a byte of sRGB steps where the rounded curve does", (): void => {
  const byte: ReturnType<typeof prepareSrgbByte> = prepareSrgbByte();
  const rounded = (light: number): number => Math.round(255 * encodeSrgb(light));
  for (let i: number = 0; i <= 100_000; ++i) assert.equal(byte(i / 100_000), rounded(i / 100_000), `${i}`);
  // On both sides of every step, a relative 1e-14 from it, and where a byte stands itself.
  for (let i: number = 0; i < 255; ++i) {
    const step: number = decodeSrgb((i + 0.5) / 255);
    assert.deepEqual([byte(step * (1 - 1e-14)), byte(step * (1 + 1e-14)), byte(decodeSrgb(i / 255))], [i, i + 1, i]);
  }
  // Half the light is 1.055 * 0.5 ^ (1 / 2.4) - 0.055 = 0.7354 of the byte range.
  assert.deepEqual([byte(0), byte(0.5), byte(1)], [0, 188, 255]);
});
