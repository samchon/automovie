import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { photoFaceScale } from "./photoFaceScale";

test("a portrait uses its own scale and never substitutes a standing height for an invalid ruler", (): void => {
  const levels = { stature: 25, floor: 1625 };
  assert.equal(photoFaceScale({ levels: {} }, 1600), undefined);
  nclose(photoFaceScale({ levels }, 1600)!, 1, 0);
  nclose(photoFaceScale({ levels, length: 30, pixels: 120 }, 1600)!, 0.25, 0);
  for (const reference of [
    { length: 30 }, { pixels: 120 }, { length: 0, pixels: 120 }, { length: 30, pixels: NaN },
    { length: 30, pixels: Infinity }, { length: Infinity, pixels: 120 },
    { length: Number.MAX_VALUE, pixels: 0.5 }, { length: Number.MIN_VALUE, pixels: 2 },
  ])
    assert.ok(Number.isNaN(photoFaceScale({ levels, ...reference }, 1600)));
  assert.ok(Number.isNaN(photoFaceScale({ levels: { stature: 100, floor: 100 } }, 1600)));
});
