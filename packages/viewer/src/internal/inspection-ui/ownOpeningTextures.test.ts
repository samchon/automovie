import assert from "node:assert/strict";
import { test } from "vitest";

import { ownOpeningTextures } from "./ownOpeningTextures";

test("renderer changes keep other owners' textures on the shared canvas", () => {
  const canvas = new EventTarget();
  const held = new Set<object>();
  const storage = {
    clear: () => held.clear(),
    list: () => [...held].map((handle) => ({ handle, type: "texture" as const, bytes: 4, text: "one" })),
  };
  const gl = { deleteTexture(handle: WebGLTexture | null) {
    assert.ok(handle && held.delete(handle));
  } };
  const shared = {};
  for (const count of [8, 16]) {
    held.add(shared);
    for (let i = 0; i < count; ++i) {
      const opening = ownOpeningTextures(gl, storage, canvas);
      for (let n = 0; n < 4; ++n) held.add({});
      const release = opening.finish();
      const later = {};
      held.add(later);
      release();
      release();
      assert.deepEqual([...held], [shared, later]);
      held.delete(later);
    }
    const interrupted = ownOpeningTextures(gl, storage, canvas);
    held.add({});
    const release = interrupted.finish();
    canvas.dispatchEvent(new Event("webglcontextlost"));
    storage.clear();
    held.add(shared);
    release();
    assert.deepEqual([...held], [shared]);
  }

  const before = {};
  const after = {};
  const restore = (): void => {
    for (let i = 0; i < 4; ++i) held.add({});
  };
  canvas.addEventListener("webglcontextlost", storage.clear);
  canvas.addEventListener("webglcontextrestored", () => { held.add(before); });
  const opening = ownOpeningTextures(gl, storage, canvas);
  restore();
  canvas.addEventListener("webglcontextrestored", restore);
  const release = opening.finish();
  canvas.addEventListener("webglcontextrestored", () => { held.add(after); });
  for (let i = 0; i < 2; ++i) {
    canvas.dispatchEvent(new Event("webglcontextlost"));
    canvas.dispatchEvent(new Event("webglcontextrestored"));
    assert.equal(held.size, 6);
  }
  canvas.removeEventListener("webglcontextrestored", restore);
  release();
  assert.deepEqual([...held], [before, after]);
  const remount = ownOpeningTextures(gl, storage, canvas);
  restore();
  remount.finish()();
  assert.deepEqual([...held], [before, after]);
});
