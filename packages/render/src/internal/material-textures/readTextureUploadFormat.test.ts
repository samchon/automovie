import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readTextureUploadFormat } from "./readTextureUploadFormat";

describe("readTextureUploadFormat", (): void => {
  function texture(
    format: THREE.AnyPixelFormat,
    type: THREE.TextureDataType,
    internalFormat: THREE.PixelFormatGPU | null = null,
  ): THREE.Texture {
    const created: THREE.Texture = new THREE.Texture();
    created.format = format;
    created.type = type;
    created.internalFormat = internalFormat;
    return created;
  }

  test("lets an explicit internal format own the storage", (): void => {
    // The client format and type here would infer rgba8 if they decided.
    const cases: readonly (readonly [THREE.PixelFormatGPU, string | undefined])[] = [
      ["RGBA32F", "rgba32f"],
      ["RGBA16F", "rgba16f"],
      ["R16F", "r16f"],
      ["RG16F", "rg16f"],
      ["RGBA8", "rgba8"],
      ["SRGB8_ALPHA8", "rgba8"],
      ["DEPTH_COMPONENT24", undefined],
    ];
    for (const [internal, storage] of cases)
      assert.equal(
        readTextureUploadFormat(texture(THREE.RGBAFormat, THREE.UnsignedByteType, internal)),
        storage,
        internal,
      );
  });

  test("infers storage from format and component type without an internal format", (): void => {
    const cases: readonly (readonly [string, THREE.AnyPixelFormat, THREE.TextureDataType, string | undefined])[] = [
      ["red halves", THREE.RedFormat, THREE.HalfFloatType, "r16f"],
      ["red floats", THREE.RedFormat, THREE.FloatType, undefined],
      ["rg halves", THREE.RGFormat, THREE.HalfFloatType, "rg16f"],
      ["rg bytes", THREE.RGFormat, THREE.UnsignedByteType, undefined],
      ["rgba bytes", THREE.RGBAFormat, THREE.UnsignedByteType, "rgba8"],
      ["rgba halves", THREE.RGBAFormat, THREE.HalfFloatType, "rgba16f"],
      ["rgba floats", THREE.RGBAFormat, THREE.FloatType, "rgba32f"],
      ["rgba shorts", THREE.RGBAFormat, THREE.UnsignedShortType, undefined],
      ["rgb bytes", THREE.RGBFormat, THREE.UnsignedByteType, undefined],
    ];
    for (const [name, format, type, storage] of cases)
      assert.equal(readTextureUploadFormat(texture(format, type)), storage, name);
  });
});
