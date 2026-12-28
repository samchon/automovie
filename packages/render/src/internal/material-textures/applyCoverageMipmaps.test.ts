import type { IAutoMovieMaterial } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test, vi } from "vitest";

import type { ICoverageMipmap } from "./ICoverageMipmap";
import { buildRenderMaterial } from "./buildRenderMaterial";
import { createCoverageMipmaps } from "./createCoverageMipmaps";
import { halveCoverageMipmap } from "./halveCoverageMipmap";

const SIZE: number = 64;

/** Opaque one-texel strands, one column in four, over a clear ground. */
function strands(): Uint8Array {
  const data: Uint8Array = new Uint8Array(4 * SIZE * SIZE).fill(255);
  for (let i: number = 0; i < SIZE * SIZE; ++i)
    if (i % 4 !== 1) data[4 * i + 3] = 0;
  return data;
}

/** Share of texels that pass the cutoff, counted without any filtering. */
function share(level: ICoverageMipmap, cutoff: number): number {
  let count: number = 0;
  for (let i: number = 3; i < level.data.length; i += 4)
    if (level.data[i]! / 255 > cutoff) ++count;
  return count / (level.width * level.height);
}

test("strands thinner than a distant texel still pass the cutoff", (): void => {
  const base: ICoverageMipmap = { data: strands(), width: SIZE, height: SIZE };
  const levels: ICoverageMipmap[] = createCoverageMipmaps(base, 0.5, true);
  assert.deepEqual(
    levels.map((level: ICoverageMipmap): number[] => [level.width, level.height]),
    [[64, 64], [32, 32], [16, 16], [8, 8], [4, 4], [2, 2], [1, 1]],
  );
  assert.equal(levels[0], base);
  // Plain averaging gives 127.5 and then 63.75 of 255, so no strand would pass
  // from the second level on. A quarter of the base does.
  assert.equal(share(base, 0.5), 0.25);
  for (const level of levels.slice(1, 6)) assert.ok(share(level, 0.5) >= 0.25);
});

test("a solid or empty image keeps its alpha at every level", (): void => {
  for (const alpha of [0, 255]) {
    const data: Uint8Array = new Uint8Array(4 * 8 * 8).fill(alpha);
    const levels: ICoverageMipmap[] = createCoverageMipmaps(
      { data, width: 8, height: 8 }, 0.5, false,
    );
    for (const level of levels)
      for (let i: number = 3; i < level.data.length; i += 4)
        assert.equal(level.data[i], alpha);
  }
});

test("sRGB colour averages in linear light and other data as stored", (): void => {
  const data: Uint8Array = Uint8Array.of(
    0, 0, 0, 255, 255, 255, 255, 255, 0, 0, 0, 255, 255, 255, 255, 255,
  );
  const base: ICoverageMipmap = { data, width: 2, height: 2 };
  // Half of linear white encodes to 1.055 * 0.5^(1/2.4) - 0.055 = 0.7354.
  assert.equal(createCoverageMipmaps(base, 0.5, true)[1]!.data[0], 188);
  assert.equal(createCoverageMipmaps(base, 0.5, false)[1]!.data[0], 128);
});

test("only a cutout replaces the mipmaps of its decoded image", (): void => {
  const build = (mode: "mask" | "opaque"): THREE.DataTexture => {
    const map: THREE.DataTexture = new THREE.DataTexture(strands(), SIZE, SIZE);
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.generateMipmaps = true;
    const input: IAutoMovieMaterial = {
      id: "card", name: null, baseColor: { r: 1, g: 1, b: 1, a: 1, hex: null },
      opacity: 1, metallic: 0, roughness: 0.5, emissive: null,
      alphaMode: mode, baseColorTexture: "coverage",
    };
    buildRenderMaterial(input, (): THREE.DataTexture => map).dispose();
    // A second surface over the same texture must not build the chain again.
    const levels: THREE.Texture["mipmaps"] = map.mipmaps;
    buildRenderMaterial(input, (): THREE.DataTexture => map).dispose();
    assert.equal(map.mipmaps, levels);
    map.dispose();
    return map;
  };
  const cutout: THREE.DataTexture = build("mask");
  assert.equal(cutout.generateMipmaps, false);
  assert.equal(cutout.mipmaps.length, 7);
  const solid: THREE.DataTexture = build("opaque");
  assert.equal(solid.generateMipmaps, true);
  assert.equal(solid.mipmaps.length, 0);
});

test("halveCoverageMipmap encodes pixels directly without per-pixel THREE.Color.setRGB calls", (): void => {
  const data: Uint8Array = Uint8Array.from(
    { length: 4 * 32 * 32 },
    (_, i): number => (i * 53) % 256,
  );
  const base: ICoverageMipmap = { data, width: 32, height: 32 };
  const setRgbSpy = vi.spyOn(THREE.Color.prototype, "setRGB");
  try {
    const srgbHalf = halveCoverageMipmap(base, true);
    const linearHalf = halveCoverageMipmap(base, false);
    assert.equal(setRgbSpy.mock.calls.length, 0);
    assert.deepEqual([srgbHalf.width, srgbHalf.height], [16, 16]);
    assert.deepEqual([linearHalf.width, linearHalf.height], [16, 16]);
  } finally {
    setRgbSpy.mockRestore();
  }
});
