import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { assignTextureColorSpace } from "./assignTextureColorSpace";
import { decodeImage } from "./decodeImage";

/** The eight-byte PNG signature (W3C PNG, 2nd edition, section 5.2). */
const SIGNATURE: number[] = [137, 80, 78, 71, 13, 10, 26, 10];

function u32(value: number): number[] {
  return [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];
}

/** One chunk with the given checksum field, which this decoder does not verify. */
function chunk(type: string, data: number[], crc: number = 0): number[] {
  return [...u32(data.length), ...[...type].map((c: string): number => c.charCodeAt(0)), ...data, ...u32(crc)];
}

/** A zlib stream of one stored deflate block (RFC 1950 and RFC 1951 section 3.2.4). */
function stored(raw: number[]): number[] {
  let a: number = 1;
  let b: number = 0;
  for (const byte of raw) {
    a = (a + byte) % 65521;
    b = (b + a) % 65521;
  }
  const length: number = raw.length;
  return [
    0x78,
    0x01,
    0x01,
    length & 255,
    length >>> 8,
    ~length & 255,
    (~length >>> 8) & 255,
    ...raw,
    ...u32(((b << 16) | a) >>> 0),
  ];
}

function header(width: number, height: number, colour: number, depth: number = 8, interlace: number = 0): number[] {
  return chunk("IHDR", [...u32(width), ...u32(height), depth, colour, 0, 0, interlace]);
}

/** A whole PNG: header, one data chunk holding the filtered rows, end. */
function png(width: number, height: number, colour: number, rows: number[][], crc: number = 0): number[] {
  return [
    ...SIGNATURE,
    ...header(width, height, colour),
    ...chunk("IDAT", stored(rows.flat()), crc),
    ...chunk("IEND", [], crc),
  ];
}

function image(bytes: number[]): { id: string; mimeType: "image/png"; data: string } {
  return { id: "tile", mimeType: "image/png", data: btoa(String.fromCharCode(...bytes)) };
}

function texels(texture: THREE.DataTexture): number[] {
  return Array.from(texture.image.data ?? []);
}

describe("decodeImage", (): void => {
  test("names a profile that is not sRGB and draws the image as it is", async (): Promise<void> => {
    const letters = (text: string): number[] => [...text].map((c: string): number => c.charCodeAt(0));
    async function read(type: string, data: number[]): Promise<THREE.DataTexture> {
      return decodeImage(image([
        ...SIGNATURE, ...header(1, 1, 2), ...chunk(type, data), ...chunk("IDAT", stored([0, 1, 2, 3])), ...chunk("IEND", []),
      ]));
    }
    const wide: THREE.DataTexture = await read("iCCP", [...letters("Display P3"), 0, 0]);
    assert.deepEqual(texels(wide), [1, 2, 3, 255]);
    const [fault] = readDrawFaults(wide);
    assert.equal(fault?.code, "texture-profile");
    assert.match(fault.message, /"tile" states the profile "Display P3"/u);
    assert.equal(readDrawFaults(await read("cICP", [9, 16, 0, 1])).length, 1);
    assert.deepEqual(readDrawFaults(await read("cICP", [1, 13, 0, 1])), []);
    assert.deepEqual(readDrawFaults(await read("iCCP", [...letters("sRGB IEC61966-2.1"), 0, 0])), []);
  });

  test("reads Radiance as linear light with its rows from the top", async (): Promise<void> => {
    const head: number[] = [..."#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 2 +X 1\n"].map(
      (c: string): number => c.charCodeAt(0),
    );
    // A mantissa of 128 at the exponent 129 is one, at 130 two; three.js divides a
    // mantissa by 255, not by 256.
    const texture: THREE.DataTexture = await decodeImage(image([...head, 128, 0, 0, 129, 0, 128, 0, 130]));
    assignTextureColorSpace(texture, THREE.SRGBColorSpace);
    assert.equal(texture.colorSpace, THREE.LinearSRGBColorSpace);
    const read: number[] = texels(texture).map(
      (half: number): number => THREE.DataUtils.fromHalfFloat(half),
    );
    assert.equal(read.length, 8);
    for (const [i, value] of [1, 0, 0, 1, 0, 2, 0, 1].entries())
      assert.ok(Math.abs(read[i]! - value) <= value / 200, `${i}: ${read[i]}`);
  });

  test("expands RGB to opaque RGBA in file row order with loaded-image sampling", async (): Promise<void> => {
    const texture: THREE.DataTexture = await decodeImage(image(png(2, 1, 2, [[0, 255, 0, 0, 0, 128, 255]])));
    assert.deepEqual(texels(texture), [255, 0, 0, 255, 0, 128, 255, 255]);
    assert.equal(texture.image.width, 2);
    assert.equal(texture.image.height, 1);
    assert.equal(texture.name, "tile");
    assert.equal(texture.format, THREE.RGBAFormat);
    assert.equal(texture.type, THREE.UnsignedByteType);
    assert.equal(texture.flipY, false);
    assert.equal(texture.magFilter, THREE.LinearFilter);
    assert.equal(texture.minFilter, THREE.LinearMipmapLinearFilter);
    assert.equal(texture.generateMipmaps, true);
  });

  test("reverses the sub, up, average and Paeth scanline filters", async (): Promise<void> => {
    // Greyscale, two pixels a row. Row 0 sub: 10, 10+5. Row 1 up: 10+1, 15+2.
    // Row 2 average: 4+floor(11/2), 6+floor((9+17)/2). Row 3 Paeth picks up both
    // times: 1+9, 2+19.
    const texture: THREE.DataTexture = await decodeImage(
      image(
        png(2, 4, 0, [
          [1, 10, 5],
          [2, 1, 2],
          [3, 4, 6],
          [4, 1, 2],
        ]),
      ),
    );
    const grey: number[] = [10, 15, 11, 17, 9, 19, 10, 21];
    assert.deepEqual(
      texels(texture),
      grey.flatMap((value: number): number[] => [value, value, value, 255]),
    );
  });

  test("keeps the alpha of greyscale-alpha and RGBA images", async (): Promise<void> => {
    assert.deepEqual(texels(await decodeImage(image(png(1, 1, 4, [[0, 7, 99]])))), [7, 7, 7, 99]);
    assert.deepEqual(texels(await decodeImage(image(png(1, 1, 6, [[0, 1, 2, 3, 4]])))), [1, 2, 3, 4]);
  });

  test("decodes chunks whose checksums are wrong, as admission never checks them", async (): Promise<void> => {
    const texture: THREE.DataTexture = await decodeImage(image(png(1, 1, 0, [[0, 42]], 0xdeadbeef)));
    assert.deepEqual(texels(texture), [42, 42, 42, 255]);
  });

  test("refuses another format on a host that decodes none", async (): Promise<void> => {
    await assert.rejects(decodeImage(image([1, 2, 3, 4, 5, 6, 7, 8])), {
      message: 'Carried image "tile" is not read: It is not a PNG file, and this host decodes no other.',
    });
  });

  test("keeps 16 bits for a linear slot and gives an sRGB slot bytes", async (): Promise<void> => {
    const file: number[] = [
      ...SIGNATURE, ...header(2, 1, 0, 16),
      ...chunk("IDAT", stored([0, 0x80, 0x00, 0x80, 0x40])), ...chunk("IEND", []),
    ];
    const texture: THREE.DataTexture = await decodeImage(image(file));
    assert.equal(texture.type, THREE.HalfFloatType);
    const halves: number[] = texels(texture).map((half: number): number => THREE.DataUtils.fromHalfFloat(half));
    assert.ok(Math.abs(halves[0]! - 0x8000 / 65535) < (1 / 2048));
    // A quarter of a byte step apart, and still two values.
    assert.notEqual(halves[0], halves[4]);
    const colour: THREE.DataTexture = texture.clone();
    assignTextureColorSpace(colour, THREE.SRGBColorSpace);
    assert.equal(colour.type, THREE.UnsignedByteType);
    assert.deepEqual(texels(colour), [128, 128, 128, 255, 128, 128, 128, 255]);
    assert.equal(texture.type, THREE.HalfFloatType);
  });

  test("clears the entries and the colour a transparency chunk names", async (): Promise<void> => {
    const palette: number[] = [
      ...SIGNATURE, ...header(4, 1, 3, 2), ...chunk("PLTE", [1, 2, 3, 4, 5, 6]), ...chunk("tRNS", [0, 128]),
      ...chunk("IDAT", stored([0, 0b00010001])), ...chunk("IEND", []),
    ];
    assert.deepEqual(texels(await decodeImage(image(palette))), [1, 2, 3, 0, 4, 5, 6, 128, 1, 2, 3, 0, 4, 5, 6, 128]);
    const keyed: number[] = [
      ...SIGNATURE, ...header(2, 1, 2), ...chunk("tRNS", [0, 9, 0, 8, 0, 7]),
      ...chunk("IDAT", stored([0, 9, 8, 7, 9, 8, 6])), ...chunk("IEND", []),
    ];
    assert.deepEqual(texels(await decodeImage(image(keyed))), [9, 8, 7, 0, 9, 8, 6, 255]);
  });

  test("refuses a chunk cut short and a file without image data", async (): Promise<void> => {
    await assert.rejects(
      decodeImage(image([...SIGNATURE, ...header(1, 1, 0), ...u32(10), 73, 68, 65, 84, 1, 2, 3])),
      { message: 'Carried image "tile" is not read: A PNG chunk is truncated.' },
    );
    await assert.rejects(decodeImage(image([...SIGNATURE, ...header(1, 1, 0), ...chunk("IEND", [])])), {
      message: 'Carried image "tile" is not read: The PNG has no image data.',
    });
  });

  test("refuses an unknown scanline filter and data of the wrong size", async (): Promise<void> => {
    await assert.rejects(decodeImage(image(png(1, 2, 0, [[0, 1], [5, 2]]))), {
      message: 'Carried image "tile" is not read: PNG row 1 has an unknown filter 5.',
    });
    await assert.rejects(decodeImage(image(png(2, 1, 2, [[0, 1, 2, 3]]))), {
      message: "Carried image \"tile\" is not read: The PNG's image data holds 4 bytes where its header asks for 7.",
    });
  });
});
