import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { passExtension } from "./passExtension";

describe("passExtension", (): void => {
  test("keeps the bare extension for the beauty pass", (): void => {
    assert.equal(passExtension("beauty", "png"), "png");
  });

  test("prefixes the extension with every guide pass name", (): void => {
    assert.equal(passExtension("depth", "png"), "depth.png");
    assert.equal(passExtension("mask", "webp"), "mask.webp");
    assert.equal(passExtension("normal", "png"), "normal.png");
  });
});
