import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readInspectorSlider } from "./readInspectorSlider";

describe("readInspectorSlider", (): void => {
  const slider = { left: 10, width: 120, thumb: 20, rightToLeft: false };

  test("reads the share the thumb's centre would have", (): void => {
    // The centre runs from 20 to 120.
    assert.equal(readInspectorSlider({ ...slider, x: 20 }), 0);
    assert.equal(readInspectorSlider({ ...slider, x: 45 }), 0.25);
    assert.equal(readInspectorSlider({ ...slider, x: 120 }), 1);
  });

  test("stays at the ends beyond them", (): void => {
    assert.equal(readInspectorSlider({ ...slider, x: -5 }), 0);
    assert.equal(readInspectorSlider({ ...slider, x: 500 }), 1);
  });

  test("begins at the right in a page read from there", (): void => {
    assert.equal(
      readInspectorSlider({ ...slider, x: 45, rightToLeft: true }),
      0.75,
    );
  });

  test("is off when the thumb fills the track", (): void => {
    assert.equal(readInspectorSlider({ ...slider, width: 20, x: 20 }), null);
  });
});
