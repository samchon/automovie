import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ITextureExtent } from "./ITextureExtent";
import { extentOf } from "./extentOf";

test("copies a positive width and height", () => {
  const source: ITextureExtent = { width: 64, height: 32 };
  const extent: ITextureExtent | undefined = extentOf(source);
  assert.deepEqual(extent, { width: 64, height: 32 });
  assert.notEqual(extent, source);
});

test("has no extent when either side is empty", () => {
  assert.equal(extentOf({ width: 0, height: 32 }), undefined);
  assert.equal(extentOf({ width: 64, height: 0 }), undefined);
  assert.equal(extentOf({ width: -1, height: 8 }), undefined);
});
