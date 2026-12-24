import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieTextureReference } from "@automovie/interface";
import * as THREE from "three";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { resolveMaterialTexture } from "./resolveMaterialTexture";

describe("resolveMaterialTexture", (): void => {
  test("resolves nothing for an absent binding, an absent resolver or a resolver miss", (): void => {
    const resolver = (): THREE.Texture => new THREE.Texture();
    assert.equal(resolveMaterialTexture(null, "srgb", resolver), null);
    assert.equal(resolveMaterialTexture(undefined, "srgb", resolver), null);
    assert.equal(resolveMaterialTexture("albedo.png", "srgb", undefined), null);
    assert.equal(resolveMaterialTexture("albedo.png", "srgb", (): undefined => undefined), null);
  });

  test("names on the material each texture that nobody supplies or that was not read", (): void => {
    const material: THREE.Material = new THREE.MeshBasicMaterial();
    const unread: THREE.Texture = new THREE.Texture();
    setDrawFault(unread, { code: "texture-missing", about: "torn.png", message: "torn" });
    assert.equal(resolveMaterialTexture(null, "srgb", undefined, material), null);
    assert.deepEqual(readDrawFaults(material), []);
    assert.equal(resolveMaterialTexture("albedo.png", "srgb", undefined, material), null);
    assert.equal(resolveMaterialTexture("relief.png", "srgb", (): undefined => undefined, material), null);
    assert.equal(resolveMaterialTexture("torn.png", "srgb", (): THREE.Texture => unread, material), null);
    assert.deepEqual(readDrawFaults(material).map(({ code, about }) => [code, about]),
      ["albedo.png", "relief.png", "torn.png"].map((about) => ["texture-missing", about]));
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

  test("reads the four sets the shaders declare, and draws a fifth by the first with a name", (): void => {
    const texture: THREE.Texture = new THREE.Texture();
    const material: THREE.Material = new THREE.MeshBasicMaterial();
    const read = (texCoord: number): THREE.Texture | null =>
      resolveMaterialTexture({ asset: "label.png", texCoord, colorSpace: "srgb" }, "srgb", (): THREE.Texture => texture, material);
    assert.equal(read(3)!.channel, 3);
    assert.deepEqual(readDrawFaults(material), []);
    assert.equal(read(4)!.channel, 0);
    assert.match(readDrawFaults(material)[0]!.message, /"label\.png" is laid by the coordinate set 0 instead of 4/u);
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
});
