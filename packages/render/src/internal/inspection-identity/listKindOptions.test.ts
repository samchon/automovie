import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMark } from "@automovie/interface";

import { listKindOptions } from "./listKindOptions";

describe("listKindOptions", (): void => {
  const mark: IAutoMovieMark = {
    path: "curve/0",
    kind: "curve/section",
    label: "Section",
    color: 0x123456,
    shape: { type: "points", points: [0, 0, 0] },
    flagged: false,
    anchor: null,
  };

  test("puts a supplied mark's kind first with the colour the mark carries", (): void => {
    const options = listKindOptions({ request: { sliver: null, trail: [], grid: null }, marks: [mark] });
    assert.deepEqual([...options.entries()][0], ["curve/section", 0x123456]);
  });

  test("adds a declared kind not already listed, without a colour, after the listed ones", (): void => {
    const options = listKindOptions(
      { request: { sliver: null, trail: [], grid: null }, marks: [mark] },
      ["custom", "curve/section"],
    );
    const entries = [...options.entries()];
    assert.deepEqual(entries.at(-1), ["custom", undefined]);
    // A declared kind that is already listed keeps its colour.
    assert.equal(options.get("curve/section"), 0x123456);
  });
});
