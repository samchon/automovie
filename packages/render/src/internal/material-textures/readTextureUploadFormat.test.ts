import * as THREE from "three";

import { assert, test } from "../../../../../test/src/support/unit";
import { readTextureUploadFormat } from "./readTextureUploadFormat";

test("readTextureUploadFormat names the storage a texture uploads as", (): void => {
  function declared(
    internalFormat: THREE.PixelFormatGPU | null,
  ): ReturnType<typeof readTextureUploadFormat> {
    const texture: THREE.Texture = new THREE.Texture();
    texture.internalFormat = internalFormat;
    return readTextureUploadFormat(texture);
  }
  assert.deepEqual(declared("RGBA32F"), "rgba32f", "32f");
  assert.deepEqual(declared("RGBA16F"), "rgba16f", "16f");
  assert.deepEqual(declared("R16F"), "r16f", "r16f");
  assert.deepEqual(declared("RG16F"), "rg16f", "rg16f");
  assert.deepEqual(declared("RGBA8"), "rgba8", "rgba8");
  assert.deepEqual(declared("SRGB8_ALPHA8"), "rgba8", "srgb");
  assert.deepEqual(declared("DEPTH_COMPONENT24"), undefined, "other");

  function inferred(
    format: THREE.AnyPixelFormat,
    type: THREE.TextureDataType,
  ): ReturnType<typeof readTextureUploadFormat> {
    const texture: THREE.Texture = new THREE.Texture();
    texture.format = format;
    texture.type = type;
    return readTextureUploadFormat(texture);
  }
  assert.deepEqual(
    inferred(THREE.RedFormat, THREE.HalfFloatType),
    "r16f",
    "red half",
  );
  assert.deepEqual(
    inferred(THREE.RGFormat, THREE.HalfFloatType),
    "rg16f",
    "rg half",
  );
  assert.deepEqual(
    inferred(THREE.RGBAFormat, THREE.UnsignedByteType),
    "rgba8",
    "bytes",
  );
  assert.deepEqual(
    inferred(THREE.RGBAFormat, THREE.HalfFloatType),
    "rgba16f",
    "halves",
  );
  assert.deepEqual(
    inferred(THREE.RGBAFormat, THREE.FloatType),
    "rgba32f",
    "floats",
  );
  assert.deepEqual(
    inferred(THREE.RGBAFormat, THREE.UnsignedShortType),
    undefined,
    "shorts",
  );
  assert.deepEqual(
    inferred(THREE.RGBFormat, THREE.UnsignedByteType),
    undefined,
    "rgb",
  );
});
