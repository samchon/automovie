import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readSceneTextureSource } from "./readSceneTextureSource";

describe("readSceneTextureSource", (): void => {
  /** A decoded 4 × 2 RGBA8 image. */
  function decoded(): THREE.DataTexture {
    const texture: THREE.DataTexture = new THREE.DataTexture(new Uint8Array(4 * 2 * 4), 4, 2);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  test("reads a decoded image's extent, format, sampler and colour space", (): void => {
    const texture: THREE.DataTexture = decoded();
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.MirroredRepeatWrapping;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.NearestFilter;
    const read = readSceneTextureSource("albedo", texture);
    assert.deepEqual(
      [read.asset, read.width, read.height, read.format, read.colorSpace, read.allocationStateKnown],
      ["albedo", 4, 2, "rgba8", "srgb", true],
    );
    assert.deepEqual(read.sampler, { wrapS: "repeat", wrapT: "mirror", minFilter: "linearMipmapLinear", magFilter: "nearest" });
    // Environment conversion samples the trilinear source bilinearly.
    assert.deepEqual(read.environmentSampler, { ...read.sampler, minFilter: "linear" });
    assert.notEqual(read.environmentSamplerState, read.samplerState);
  });

  test("names sharing by the Source and Texture objects and upload state by its declarations", (): void => {
    const texture: THREE.DataTexture = decoded();
    const sharing: THREE.Texture = texture.clone();
    const first = readSceneTextureSource("a", texture);
    const second = readSceneTextureSource("b", sharing);
    assert.equal(second.sourceIdentity, first.sourceIdentity);
    assert.notEqual(second.textureIdentity, first.textureIdentity);
    assert.equal(second.uploadState, first.uploadState);
    sharing.flipY = !texture.flipY;
    assert.notEqual(readSceneTextureSource("b", sharing).uploadState, first.uploadState);
  });

  test("leaves a native sampler outside the portable set undeclared but keeps its state", (): void => {
    const nonportable: THREE.DataTexture = decoded();
    nonportable.minFilter = THREE.NearestMipmapNearestFilter;
    const read = readSceneTextureSource("a", nonportable);
    assert.equal(read.sampler, undefined);
    assert.notEqual(read.samplerState, null);
  });

  test("measures a manual mip chain by its base level and stops certifying its allocation", (): void => {
    const texture: THREE.DataTexture = decoded();
    texture.mipmaps = [
      { data: new Uint8Array(8 * 4 * 4), width: 8, height: 4 },
      { data: new Uint8Array(4 * 2 * 4), width: 4, height: 2 },
    ];
    texture.generateMipmaps = false;
    const read = readSceneTextureSource("a", texture);
    assert.deepEqual(
      [read.width, read.height, read.explicitMipmaps, read.mipmapped, read.allocationStateKnown],
      [8, 4, true, true, false],
    );
  });

  test("keeps layered, volume and render-target products outside two-dimensional format admission", (): void => {
    const array: THREE.DataArrayTexture = new THREE.DataArrayTexture(new Uint8Array(4 * 2 * 4 * 2), 4, 2, 2);
    const volume: THREE.Data3DTexture = new THREE.Data3DTexture(new Uint8Array(4 * 2 * 4), 4, 2, 1);
    const target: THREE.Texture = new THREE.WebGLRenderTarget(4, 2).texture;
    for (const [name, texture] of [["array", array], ["volume", volume], ["target", target]] as const) {
      const read = readSceneTextureSource(name, texture);
      assert.deepEqual([read.width, read.height, read.format, read.allocationStateKnown], [4, 2, undefined, false], name);
    }
  });

  test("refuses a texture without a decoded two-dimensional extent", (): void => {
    assert.throws(
      (): unknown => readSceneTextureSource("missing", new THREE.Texture()),
      { message: 'Texture asset "missing" has no decoded two-dimensional extent.' },
    );
  });

  test("names the environment background format by component type", (): void => {
    const rows: readonly (readonly [THREE.TextureDataType, string | undefined])[] = [
      [THREE.UnsignedByteType, "rgba8"],
      [THREE.HalfFloatType, "rgba16f"],
      [THREE.FloatType, "rgba32f"],
      [THREE.ShortType, undefined],
    ];
    for (const [type, format] of rows) {
      const texture: THREE.DataTexture = decoded();
      texture.type = type;
      assert.equal(readSceneTextureSource("env", texture).environmentBackgroundFormat, format, String(format));
    }
  });
});
