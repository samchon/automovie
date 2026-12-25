import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieFilmColorLayer } from "@automovie/interface";

import { resolveFilmBeautyCompositionImplementation } from "./resolveFilmBeautyCompositionImplementation";

const WHITE: IAutoMovieFilmColorLayer["color"] = { r: 1, g: 1, b: 1, a: 1, hex: "#ffffff" };

test("a full layer is the one source, and a fractional layer leaves the rest to black or to nothing", (): void => {
  const cut = { weight: 1, shot: "cut" };
  const [only, ...none] = resolveFilmBeautyCompositionImplementation([cut]).sources;
  assert.ok(only!.type === "picture" && only.layer === cut);
  assert.equal(none.length, 0);

  for (const weight of [0, 0.25])
    for (const [transparent, alpha] of [[false, 1], [true, 0]] as const) {
      const shot = { weight, shot: "fade" };
      const [picture, rest] = resolveFilmBeautyCompositionImplementation([shot], transparent).sources;
      assert.ok(picture!.type === "picture" && picture.layer === shot);
      assert.deepEqual(rest, {
        type: "color", color: { r: 0, g: 0, b: 0, a: alpha, hex: "#000000" }, weight: 1 - weight,
      });
    }
});

test("keeps any number of pictures and colours in order at their own weights", (): void => {
  const layers = [
    { weight: 0.5, shot: "a" },
    { type: "color" as const, color: WHITE, weight: 0.125 },
    { weight: 0.25, shot: "b" },
    { weight: 0.125, shot: "c" },
  ];
  const { sources } = resolveFilmBeautyCompositionImplementation<{ weight: number; shot: string }>(layers);
  assert.deepEqual(
    sources.map((source) => [source.type === "picture" ? source.layer.shot : source.color.hex, source.weight]),
    [["a", 0.5], ["#ffffff", 0.125], ["b", 0.25], ["c", 0.125]],
  );
});

test("a layer with a window counts for no sum, and alone it lies over the rest", (): void => {
  const all = { left: 0, top: 0, right: 1, bottom: 1 };
  const inset = { weight: 0.75, window: { cover: 0.75, crop: all, place: all, matte: null } };
  const [picture, rest] = resolveFilmBeautyCompositionImplementation([inset]).sources;
  assert.ok(picture!.type === "picture" && picture.layer === inset);
  assert.equal(rest!.weight, 1);
  assert.equal(resolveFilmBeautyCompositionImplementation([{ weight: 1 }, inset]).sources.length, 2);
});

test("a colour alone is a picture of its own", (): void => {
  assert.deepEqual(
    resolveFilmBeautyCompositionImplementation([{ type: "color", color: WHITE, weight: 1 }]).sources,
    [{ type: "color", color: WHITE, weight: 1 }],
  );
});

test("admits a sum that differs from one only by the rounding of its terms", (): void => {
  const third = { weight: 0.1 };
  assert.equal(resolveFilmBeautyCompositionImplementation(Array.from({ length: 10 }, () => third)).sources.length, 10);
});

test("refuses an empty list, mismatched weights, and invalid weights", (): void => {
  assert.throws(() => resolveFilmBeautyCompositionImplementation([]), /at least one layer/);
  for (const layers of [[{ weight: 0.5 }, { weight: 0.25 }], [{ weight: 1 }, { weight: 0.5 }]])
    assert.throws(() => resolveFilmBeautyCompositionImplementation(layers), /must sum to one/);
  assert.throws(
    () => resolveFilmBeautyCompositionImplementation([{ type: "color", color: WHITE, weight: 0.5 }]),
    /must sum to one/,
  );
  for (const weight of [-Number.MIN_VALUE, 1 + Number.EPSILON, 1.5, Number.NaN, Infinity, -Infinity])
    assert.throws(
      () => resolveFilmBeautyCompositionImplementation([{ weight: 0 }, { weight }]),
      /must be inside \[0, 1\]/,
    );
});
