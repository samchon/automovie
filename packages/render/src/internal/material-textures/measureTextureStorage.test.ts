import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { ITextureExtent } from "./ITextureExtent";
import { measureTextureStorage } from "./measureTextureStorage";

describe("measureTextureStorage", (): void => {
  function plain(
    format: THREE.AnyPixelFormat,
    type: THREE.TextureDataType,
    internalFormat: THREE.PixelFormatGPU | null = null,
  ): THREE.Texture {
    const texture: THREE.Texture = new THREE.Texture();
    texture.format = format;
    texture.type = type;
    texture.internalFormat = internalFormat;
    texture.generateMipmaps = false;
    return texture;
  }

  test("counts a block format by whole blocks down to one texel", (): void => {
    const levels: ITextureExtent[] = Array.from(
      { length: 11 },
      (_: unknown, level: number): ITextureExtent => ({ width: 1024 >> level, height: 1024 >> level }),
    );
    const texture: THREE.CompressedTexture = new THREE.CompressedTexture(
      [],
      1024,
      1024,
      THREE.RGBA_BPTC_Format,
      THREE.UnsignedByteType,
    );
    // 16 bytes for each block of 4 x 4: 87,383 blocks in eleven levels.
    assert.equal(measureTextureStorage(texture, levels[0]!, 1, levels), 1_398_128);
  });

  test("counts one level of every kind of format", (): void => {
    const rows: readonly (readonly [string, THREE.Texture, number | null])[] = [
      ["one byte", plain(THREE.RedFormat, THREE.UnsignedByteType), 1],
      ["two bytes", plain(THREE.RGFormat, THREE.UnsignedByteType), 2],
      ["one half", plain(THREE.RedFormat, THREE.HalfFloatType), 2],
      ["one float", plain(THREE.RedFormat, THREE.FloatType), 4],
      ["four halves", plain(THREE.RGBAFormat, THREE.HalfFloatType), 8],
      ["three integers", plain(THREE.RGBIntegerFormat, THREE.UnsignedIntType), 12],
      ["shared exponent", plain(THREE.RGBFormat, THREE.UnsignedInt5999Type), 4],
      ["packed 4444", plain(THREE.RGBAFormat, THREE.UnsignedShort4444Type), 2],
      ["stated packed floats", plain(THREE.RGBFormat, THREE.HalfFloatType, "R11F_G11F_B10F"), 4],
      ["stated plain RGBA", plain(THREE.RGBAFormat, THREE.UnsignedByteType, "RGBA"), 4],
      ["depth", plain(THREE.DepthFormat, THREE.UnsignedIntType), 4],
      ["short depth", plain(THREE.DepthFormat, THREE.UnsignedShortType), 2],
      ["float depth and stencil", plain(THREE.DepthStencilFormat, THREE.FloatType), 8],
      ["depth of a type without a format", plain(THREE.DepthFormat, THREE.IntType), null],
      ["a pair without a size", plain(THREE.RGBAFormat, THREE.UnsignedInt248Type), null],
    ];
    for (const [name, texture, bytes] of rows)
      assert.equal(
        measureTextureStorage(texture, { width: 3, height: 5 }, 1, []),
        bytes === null ? null : bytes * 15,
        name,
      );
  });

  test("halves a volume's depth with its levels and keeps an array's layers", (): void => {
    const volume: THREE.Data3DTexture = new THREE.Data3DTexture(null, 4, 4, 4);
    const layers: THREE.DataArrayTexture = new THREE.DataArrayTexture(null, 4, 4, 4);
    for (const texture of [volume, layers]) {
      texture.format = THREE.RedFormat;
      texture.generateMipmaps = true;
    }
    assert.equal(measureTextureStorage(volume, { width: 4, height: 4 }, 4, []), 16 * 4 + 4 * 2 + 1);
    assert.equal(measureTextureStorage(layers, { width: 4, height: 4 }, 4, []), (16 + 4 + 1) * 4);
  });
});
