import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { moveInspectorSlider } from "./moveInspectorSlider";

describe("moveInspectorSlider", (): void => {
  const slider = { at: 40, last: 96, step: 1, rightToLeft: false };

  test("moves by a frame, by a tenth in whole frames and to the ends", (): void => {
    const places: Record<string, number> = {
      ArrowRight: 41,
      ArrowUp: 41,
      ArrowLeft: 39,
      ArrowDown: 39,
      PageUp: 50,
      PageDown: 30,
      Home: 0,
      End: 96,
    };
    for (const [key, place] of Object.entries(places))
      assert.equal(moveInspectorSlider({ ...slider, key }), place, key);
  });

  test("turns the side arrows in a page read from right to left", (): void => {
    const page = { ...slider, rightToLeft: true };
    assert.equal(moveInspectorSlider({ ...page, key: "ArrowRight" }), 39);
    assert.equal(moveInspectorSlider({ ...page, key: "ArrowUp" }), 41);
  });

  test("stays at the ends, moves by a step on a short slider and leaves other keys", (): void => {
    assert.equal(
      moveInspectorSlider({ ...slider, at: 96, key: "ArrowRight" }),
      96,
    );
    assert.equal(
      moveInspectorSlider({ ...slider, at: 0, last: 3, key: "PageUp" }),
      1,
    );
    assert.equal(moveInspectorSlider({ ...slider, key: " " }), null);
    assert.equal(moveInspectorSlider({ ...slider, key: "toString" }), null);
  });
});
