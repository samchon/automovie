import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { decodePng } from "./decodePng";
import type { IPngTexels } from "./IPngTexels";
import { encodeSamplePng } from "./encodeSamplePng";
import { walkPngChunks } from "./walkPngChunks";

const decode = (file: Uint8Array): Promise<IPngTexels> => decodePng(file, { checksums: true, transparency: true });

describe("encodeSamplePng", (): void => {
  test("keeps every level of a 16-bit depth ramp", async (): Promise<void> => {
    const samples: Float64Array = Float64Array.from({ length: 65_536 }, (_: unknown, i: number): number => i / 65_535);
    const { data } = await decode(await encodeSamplePng({ width: 256, height: 256, bitDepth: 16, color: "gray", colorSpace: "data", samples }));
    assert.ok(data instanceof Uint16Array);
    assert.ok(samples.every((_: number, i: number): boolean => data[i * 4] === i && data[i * 4 + 3] === 65_535));
  });

  test("stores each layout in its own channels at both depths", async (): Promise<void> => {
    const cases: ["gray" | "gray-alpha" | "rgb" | "rgba", number[], number[]][] = [
      ["gray", [0.2], [51, 51, 51, 255]],
      ["gray-alpha", [0.2, 0.4], [51, 51, 51, 102]],
      ["rgb", [0.2, 0.4, 0.6], [51, 102, 153, 255]],
      ["rgba", [0.2, 0.4, 0.6, 0.8], [51, 102, 153, 204]],
    ];
    for (const [color, samples, bytes] of cases)
      for (const bitDepth of [8, 16] as const) {
        const { data } = await decode(await encodeSamplePng({ width: 1, height: 1, bitDepth, color, colorSpace: "srgb", samples }));
        assert.deepEqual([...data], bitDepth === 8 ? bytes : bytes.map((byte: number): number => byte * 257));
      }
  });

  test("tells the colour meaning before the image data, and none for data", async (): Promise<void> => {
    const types = async (colorSpace: "srgb" | "linear" | "data"): Promise<string[]> =>
      walkPngChunks(await encodeSamplePng({ width: 1, height: 1, bitDepth: 8, color: "gray", colorSpace, samples: [1] })).chunks.map(
        (chunk): string => chunk.type,
      );
    assert.deepEqual(await types("srgb"), ["IHDR", "gAMA", "sRGB", "IDAT", "IEND"]);
    assert.deepEqual(await types("linear"), ["IHDR", "gAMA", "IDAT", "IEND"]);
    assert.deepEqual(await types("data"), ["IHDR", "IDAT", "IEND"]);
  });

  test("refuses an empty size, a wrong count and a sample out of range", async (): Promise<void> => {
    const one = { width: 1, height: 1, bitDepth: 16, color: "gray", colorSpace: "data" } as const;
    await assert.rejects(encodeSamplePng({ ...one, height: 0, samples: [] }), /A PNG of 1x0 pixels cannot be written/);
    await assert.rejects(encodeSamplePng({ ...one, samples: [0, 0] }), /takes 1 samples, not 2/);
    await assert.rejects(encodeSamplePng({ ...one, samples: [1.5] }), /PNG sample 0 is 1.5, outside zero to one/);
  });
});
