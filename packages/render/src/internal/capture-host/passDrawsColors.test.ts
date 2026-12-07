import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { passDrawsColors } from "./passDrawsColors";

describe("passDrawsColors", (): void => {
  test("lets only the beauty and clay shades draw colour assignments", (): void => {
    assert.equal(passDrawsColors("beauty"), true);
    assert.equal(passDrawsColors("clay"), true);
    assert.equal(passDrawsColors("depth"), false);
    assert.equal(passDrawsColors("normal"), false);
    assert.equal(passDrawsColors("faces"), false);
  });
});
