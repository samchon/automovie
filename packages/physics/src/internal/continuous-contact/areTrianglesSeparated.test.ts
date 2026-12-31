import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { areTrianglesSeparated } from "./areTrianglesSeparated";

type Triangle = readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];

const at = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });

describe("the proof by one direction that two moving triangles stay apart", (): void => {
  // It lies in the plane x + y + z = 0.
  const face: Triangle = [at(0, 0, 0), at(1, -1, 0), at(0, 1, -1)];
  // Its corners rise by 1 / 4, 5 / 4 and 5 / 4 along (1, 1, 1), and its own normal is (1, 1, -2).
  const needle: Triangle = [at(0.25, 0.25, 0.25), at(1.75, 0.75, 1.25), at(0.75, 1.75, 1.25)];

  /** The triangle after `rise` along (1, 1, 1) and `slide` along (1, -1, 0). */
  const moved = ([a, b, c]: Triangle, rise: number, slide: number): Triangle => {
    const place = ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 =>
      at(x + rise + slide, y + rise - slide, z + rise);
    return [place(a), place(b), place(c)];
  };

  test("triangles that slide past a tilted face are proven up to their distance from its plane", (): void => {
    // Both stay at the root of 3 / 16 metres, 0.4330, above the plane and come that near halfway.
    for (const [begin, end] of [
      [moved(face, 0.25, -4), moved(face, 0.25, 4)],
      [moved(needle, 0, -4), moved(needle, 0, 4)],
    ] as const)
      for (const separation of [0, 0.43, 0.44]) {
        assert.equal(areTrianglesSeparated([face, begin], [face, end], separation), separation < 0.44);
        assert.equal(areTrianglesSeparated([begin, face], [end, face], separation), separation < 0.44);
      }
  });

  test("a triangle that goes through another is not proven", (): void => {
    const [begin, end] = [moved(face, 0.25, 0), moved(face, -0.25, 0)];
    assert.equal(areTrianglesSeparated([face, begin], [face, end], 0), false);
    assert.equal(areTrianglesSeparated([begin, face], [end, face], 0), false);
  });
});
