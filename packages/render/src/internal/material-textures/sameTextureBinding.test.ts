import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieTextureReference } from "@automovie/interface";

import { sameTextureBinding } from "./sameTextureBinding";

describe("sameTextureBinding", (): void => {
  const transform: NonNullable<IAutoMovieTextureReference["transform"]> = {
    offset: { x: 0.5, y: 0 },
    scale: { x: 40, y: 40 },
    rotationDeg: 0,
  };
  const sampler: NonNullable<IAutoMovieTextureReference["sampler"]> = {
    wrapS: "repeat",
    wrapT: "repeat",
    minFilter: "linear",
    magFilter: "linear",
  };
  const base: IAutoMovieTextureReference = {
    asset: "tile",
    texCoord: 0,
    colorSpace: "srgb",
    transform,
    sampler,
  };

  test("equates bindings spelled in different key orders", (): void => {
    assert.ok(sameTextureBinding(base, {
      sampler: { magFilter: "linear", minFilter: "linear", wrapT: "repeat", wrapS: "repeat" },
      colorSpace: "srgb",
      transform: { rotationDeg: 0, scale: { y: 40, x: 40 }, offset: { y: 0, x: 0.5 } },
      texCoord: 0,
      asset: "tile",
    }));
  });

  test("separates bindings that differ in any field or omit one", (): void => {
    const { transform: _transform, ...untransformed } = base;
    const { sampler: _sampler, ...unsampled } = base;
    const others: IAutoMovieTextureReference[] = [
      { ...base, asset: "tile2" },
      { ...base, texCoord: 1 },
      { ...base, coordinateSource: "normalized" },
      { ...base, colorSpace: "linear" },
      { ...base, transform: { ...transform, offset: { x: 0, y: 0 } } },
      { ...base, transform: { ...transform, offset: { x: 0.5, y: 1 } } },
      { ...base, transform: { ...transform, scale: { x: 1, y: 40 } } },
      { ...base, transform: { ...transform, scale: { x: 40, y: 1 } } },
      { ...base, transform: { ...transform, rotationDeg: 90 } },
      { ...base, sampler: { ...sampler, wrapS: "clamp" } },
      { ...base, sampler: { ...sampler, wrapT: "clamp" } },
      { ...base, sampler: { ...sampler, minFilter: "nearest" } },
      { ...base, sampler: { ...sampler, magFilter: "nearest" } },
      untransformed,
      unsampled,
    ];
    for (const other of others) {
      assert.equal(sameTextureBinding(base, other), false, JSON.stringify(other));
      assert.equal(sameTextureBinding(other, base), false, JSON.stringify(other));
    }
  });
});
