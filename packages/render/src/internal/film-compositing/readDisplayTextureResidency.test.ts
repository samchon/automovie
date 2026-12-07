import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { readDisplayTextureResidency } from "./readDisplayTextureResidency";

describe("readDisplayTextureResidency", (): void => {
  test("reports the current extent with three resident copies", (): void => {
    assert.deepEqual(readDisplayTextureResidency({ width: 1920, height: 1080 }), { width: 1920, height: 1080, copies: 3 });
  });
});
