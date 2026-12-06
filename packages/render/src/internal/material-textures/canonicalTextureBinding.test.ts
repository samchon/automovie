import type { IAutoMovieTextureReference } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { canonicalTextureBinding } from "./canonicalTextureBinding";

describe("canonicalTextureBinding", (): void => {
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

  test("spells equal bindings in different key orders as one text", (): void => {
    const reordered: IAutoMovieTextureReference = {
      sampler: { magFilter: "linear", minFilter: "linear", wrapT: "repeat", wrapS: "repeat" },
      colorSpace: "srgb",
      transform: { rotationDeg: 0, scale: { y: 40, x: 40 }, offset: { y: 0, x: 0.5 } },
      texCoord: 0,
      asset: "tile",
    };
    assert.equal(canonicalTextureBinding(reordered), canonicalTextureBinding(base));
  });

  test("writes the fields in the fixed order with null for absent parts", (): void => {
    assert.equal(
      canonicalTextureBinding({ asset: "a", texCoord: 0, colorSpace: "linear" }),
      '["a",0,null,"linear",null,null]',
    );
  });

  test("separates bindings that differ in any field", (): void => {
    const texts: Set<string> = new Set([
      canonicalTextureBinding(base),
      canonicalTextureBinding({ ...base, colorSpace: "linear" }),
      canonicalTextureBinding({ ...base, texCoord: 1 }),
      canonicalTextureBinding({ ...base, transform: { ...transform, rotationDeg: 90 } }),
      canonicalTextureBinding({ ...base, sampler: { ...sampler, wrapS: "clamp" } }),
      canonicalTextureBinding({ ...base, asset: "tile2" }),
    ]);
    assert.equal(texts.size, 6);
  });
});
