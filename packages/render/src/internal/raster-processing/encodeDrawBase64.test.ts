import assert from "node:assert/strict";
import { test } from "vitest";
import { encodeDrawBase64 } from "./encodeDrawBase64";

test("encodeDrawBase64 writes the padded text of a view into a larger buffer", (): void => {
  const bytes: Uint8Array = new Uint8Array([9, 4, 5, 6, 255, 9]).subarray(1, 5);
  assert.equal(encodeDrawBase64(bytes), btoa(String.fromCharCode(4, 5, 6, 255)));
});
