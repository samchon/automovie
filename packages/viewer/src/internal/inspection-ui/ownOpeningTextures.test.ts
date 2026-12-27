import assert from "node:assert/strict";
import { test } from "vitest";

import { ownOpeningTextures } from "./ownOpeningTextures";

test("renderer changes keep other owners' textures on the shared canvas", () => {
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
      const opening = ownOpeningTextures(gl, storage);
      for (let n = 0; n < 4; ++n) held.add({});
      const release = opening.finish();
      const later = {};
      held.add(later);
      release();
      release();
      assert.deepEqual([...held], [shared, later]);
      held.delete(later);
    }
    const interrupted = ownOpeningTextures(gl, storage);
    held.add({});
    const release = interrupted.finish();
    storage.clear();
    held.add(shared);
    release();
    assert.deepEqual([...held], [shared]);
  }
});
