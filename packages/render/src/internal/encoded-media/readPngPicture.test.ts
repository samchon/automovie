import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieProductionPngProfile } from "@automovie/interface";

import { SIGNATURE } from "../raster-processing/SIGNATURE";
import { encodeSamplePng } from "../raster-processing/encodeSamplePng";
import { walkPngChunks } from "../raster-processing/walkPngChunks";
import { writePngChunk } from "../raster-processing/writePngChunk";
import { assertProductionPngPicture } from "./assertProductionPngPicture";
import { readPngPicture } from "./readPngPicture";
import { resolveProductionPngProfile } from "./resolveProductionPngProfile";

/** A file of one grey pixel with more chunks after its header. */
async function noted(...notes: [type: string, data: number[]][]): Promise<Uint8Array> {
  const file: Uint8Array = await encodeSamplePng({ width: 1, height: 1, bitDepth: 8, color: "gray", colorSpace: "data", samples: [1] });
  const [header, ...rest] = walkPngChunks(file).chunks.map((chunk): Uint8Array => writePngChunk(chunk.type, chunk.data));
  return Uint8Array.from(
    [Uint8Array.from(SIGNATURE), header!, ...notes.map(([type, data]): Uint8Array => writePngChunk(type, Uint8Array.from(data))), ...rest].flatMap(
      (part: Uint8Array): number[] => [...part],
    ),
  );
}

describe("readPngPicture", (): void => {
  test("finds what each profile states in the file written for it", async (): Promise<void> => {
    // Every layout, depth and colour space once: the file states each apart from the others.
    for (const [color, bitDepth, colorSpace] of [
      ["gray", 16, "data"],
      ["gray-alpha", 8, "linear"],
      ["rgb", 16, "srgb"],
      ["rgba", 8, "srgb"],
    ] as const) {
      const profile: IAutoMovieProductionPngProfile = resolveProductionPngProfile({ role: "chart", width: 9, height: 3, bitDepth, color, colorSpace });
      const samples: number[] = new Array<number>(27 * { gray: 1, "gray-alpha": 2, rgb: 3, rgba: 4 }[color]).fill(0.5);
      assertProductionPngPicture({ profile, actual: await readPngPicture(await encodeSamplePng({ ...profile, samples })) });
    }
  });

  test("tells a colour picture from data and linear light from sRGB", async (): Promise<void> => {
    const profile: IAutoMovieProductionPngProfile = resolveProductionPngProfile({ role: "depth", width: 1, height: 1, bitDepth: 16, color: "gray", colorSpace: "data" });
    const file = async (colorSpace: "srgb" | "linear"): Promise<Uint8Array> => encodeSamplePng({ ...profile, colorSpace, samples: [0.5] });
    for (const colorSpace of ["srgb", "linear"] as const) {
      const actual = await readPngPicture(await file(colorSpace));
      assert.throws((): void => assertProductionPngPicture({ profile, actual }), {
        message: `PNG depth profile mismatch at colorSpace: expected data, observed ${colorSpace}.`,
      });
    }
  });

  test("ranks the colour chunks and reads aspect, orientation and the clear colour", async (): Promise<void> => {
    const picture = await readPngPicture(
      await noted(["gAMA", [0, 0, 0xb1, 0x8f]], ["cICP", [9, 16, 0, 1]], ["sRGB", [0]], ["pHYs", [0, 0, 0, 2, 0, 0, 0, 1, 0]], ["tRNS", [0, 0]], ["eXIf", [0]]),
    );
    assert.deepEqual(picture, {
      width: 1,
      height: 1,
      bitDepth: 8,
      color: "gray",
      alpha: "straight",
      interlace: "none",
      colorSpace: "cicp",
      gamma: 0.45455,
      pixelAspect: { kind: "explicit", x: 2, y: 1, unit: 0 },
      orientation: "metadata-present",
    });
    assert.equal((await readPngPicture(await noted(["iCCP", [0]], ["gAMA", [0, 0, 0xb1, 0x8f]]))).colorSpace, "icc");
  });

  test("refuses a file whose image data is damaged", async (): Promise<void> => {
    const file: Uint8Array = await noted();
    file[file.length - 20]! ^= 1;
    await assert.rejects(readPngPicture(file), /fails its CRC/);
  });
});
