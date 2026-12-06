import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
