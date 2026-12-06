import type { IAutoMovieTextureReference } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resolveMaterialTexture } from "./resolveMaterialTexture";

describe("resolveMaterialTexture", (): void => {
  test("resolves nothing for an absent binding, an absent resolver or a resolver miss", (): void => {
    const resolver = (): THREE.Texture => new THREE.Texture();
    assert.equal(resolveMaterialTexture(null, "srgb", resolver), null);
    assert.equal(resolveMaterialTexture(undefined, "srgb", resolver), null);
    assert.equal(resolveMaterialTexture("albedo.png", "srgb", undefined), null);
    assert.equal(resolveMaterialTexture("albedo.png", "srgb", (): undefined => undefined), null);
  });

  test("normalizes shorthand in the slot's color space and writes channel and version", (): void => {
    const texture: THREE.Texture = new THREE.Texture();
    const requests: IAutoMovieTextureReference[] = [];
    const resolved: THREE.Texture | null = resolveMaterialTexture("relief.png", "linear", (reference) => {
      requests.push(reference);
      return texture;
    });
    assert.equal(resolved, texture);
    assert.deepEqual(requests, [{ asset: "relief.png", texCoord: 0, colorSpace: "linear" }]);
    assert.equal(texture.colorSpace, THREE.NoColorSpace);
    assert.equal(texture.channel, 0);
    assert.equal(texture.version, 1);
    // Without a sampler the texture keeps three's defaults.
    assert.equal(texture.wrapS, THREE.ClampToEdgeWrapping);
    assert.equal(texture.minFilter, THREE.LinearMipmapLinearFilter);
  });

  test("writes the reference's transform, channel and sampler", (): void => {
    const texture: THREE.Texture = new THREE.Texture();
    resolveMaterialTexture(
      {
        asset: "tile.png",
        texCoord: 1,
        colorSpace: "srgb",
        transform: { offset: { x: 0.25, y: 0.5 }, scale: { x: 4, y: 2 }, rotationDeg: 180 },
        sampler: { wrapS: "mirror", wrapT: "clamp", minFilter: "nearestMipmapLinear", magFilter: "nearest" },
      },
      "linear",
      (): THREE.Texture => texture,
    );
    assert.equal(texture.colorSpace, THREE.SRGBColorSpace);
    assert.equal(texture.channel, 1);
    assert.deepEqual(texture.offset.toArray(), [0.25, 0.5]);
    assert.deepEqual(texture.repeat.toArray(), [4, 2]);
    assert.ok(Math.abs(texture.rotation - Math.PI) < 1e-15);
    assert.deepEqual(
      [texture.wrapS, texture.wrapT, texture.minFilter, texture.magFilter],
      [THREE.MirroredRepeatWrapping, THREE.ClampToEdgeWrapping, THREE.NearestMipmapLinearFilter, THREE.NearestFilter],
    );
  });

  test("maps every sampler spelling to its three constant", (): void => {
    const cases: [IAutoMovieTextureReference["sampler"], THREE.Wrapping, THREE.MinificationTextureFilter, THREE.MagnificationTextureFilter][] = [
      [{ wrapS: "repeat", wrapT: "repeat", minFilter: "nearest", magFilter: "linear" }, THREE.RepeatWrapping, THREE.NearestFilter, THREE.LinearFilter],
      [{ wrapS: "clamp", wrapT: "clamp", minFilter: "linear", magFilter: "linear" }, THREE.ClampToEdgeWrapping, THREE.LinearFilter, THREE.LinearFilter],
      [{ wrapS: "mirror", wrapT: "mirror", minFilter: "linearMipmapLinear", magFilter: "nearest" }, THREE.MirroredRepeatWrapping, THREE.LinearMipmapLinearFilter, THREE.NearestFilter],
    ];
    for (const [sampler, wrap, min, mag] of cases) {
      const texture: THREE.Texture = new THREE.Texture();
      resolveMaterialTexture({ asset: "a", texCoord: 0, colorSpace: "srgb", sampler }, "srgb", (): THREE.Texture => texture);
      assert.deepEqual([texture.wrapS, texture.wrapT, texture.minFilter, texture.magFilter], [wrap, wrap, min, mag]);
    }
  });
});
