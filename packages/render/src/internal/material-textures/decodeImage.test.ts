import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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

  test("refuses bytes that are not a PNG", async (): Promise<void> => {
    await assert.rejects(decodeImage(image([1, 2, 3, 4, 5, 6, 7, 8])), {
      message: 'Carried image "tile" is not a PNG.',
    });
  });

  test("refuses headers outside the admitted 8-bit non-interlaced subset", async (): Promise<void> => {
    const message: string =
      'Carried image "tile" must be a non-interlaced 8-bit greyscale, greyscale-alpha, RGB or RGBA PNG.';
    for (const bad of [header(1, 1, 0, 16), header(1, 1, 3), header(1, 1, 2, 8, 1)])
      await assert.rejects(decodeImage(image([...SIGNATURE, ...bad, ...chunk("IEND", [])])), { message });
  });

  test("refuses a chunk cut short and a file without image data", async (): Promise<void> => {
    await assert.rejects(
      decodeImage(image([...SIGNATURE, ...header(1, 1, 0), ...u32(10), 73, 68, 65, 84, 1, 2, 3])),
      { message: 'Carried image "tile" ends inside a chunk.' },
    );
    await assert.rejects(decodeImage(image([...SIGNATURE, ...header(1, 1, 0), ...chunk("IEND", [])])), {
      message: 'Carried image "tile" has no image header or data.',
    });
  });

  test("refuses an unknown scanline filter and data of the wrong size", async (): Promise<void> => {
    await assert.rejects(decodeImage(image(png(1, 2, 0, [[0, 1], [5, 2]]))), {
      message: 'Carried image "tile" uses unknown scanline filter 5.',
    });
    await assert.rejects(decodeImage(image(png(2, 1, 2, [[0, 1, 2, 3]]))), {
      message: 'Carried image "tile" has image data that does not match its size.',
    });
  });
});
