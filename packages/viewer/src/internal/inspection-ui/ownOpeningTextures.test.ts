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

test("finishes removing listeners and deleting owned textures even when listener removal or deleteTexture throws", () => {
  const removeError: Error = new Error("removeEventListener failed");
  const deleteError: Error = new Error("deleteTexture failed");
  const removedEvents: string[] = [];
  const target = new EventTarget();
  const throwingCanvas: EventTarget = {
    addEventListener: target.addEventListener.bind(target),
    dispatchEvent: target.dispatchEvent.bind(target),
    removeEventListener: (
      type: string,
      listener: EventListenerOrEventListenerObject | null,
      options?: boolean | EventListenerOptions,
    ): void => {
      removedEvents.push(type);
      target.removeEventListener(type, listener, options);
      if (type === "webglcontextlost") throw removeError;
    },
  };

  const shared = {};
  const ownedA = {};
  const ownedB = {};
  const held = new Set<object>([shared]);
  const storage = {
    clear: (): void => held.clear(),
    list: () =>
      [...held].map((handle) => ({
        handle,
        type: "texture" as const,
        bytes: 4,
        text: "one",
      })),
  };
  const deleted: object[] = [];
  const gl = {
    deleteTexture(handle: WebGLTexture | null): void {
      if (handle === null) return;
      deleted.push(handle);
      held.delete(handle);
      if (handle === ownedA) throw deleteError;
    },
  };

  const opening = ownOpeningTextures(gl, storage, throwingCanvas);
  held.add(ownedA);
  held.add(ownedB);
  const release = opening.finish();

  assert.throws(
    (): void => release(),
    (error: unknown): boolean =>
      error instanceof AggregateError &&
      error.errors.length === 2 &&
      error.errors[0] === removeError &&
      error.errors[1] === deleteError,
  );
  // Every listener removal ran and both owned textures were deleted while the shared texture stayed intact.
  assert.deepEqual(removedEvents, [
    "webglcontextlost",
    "webglcontextrestored",
    "webglcontextrestored",
  ]);
  assert.deepEqual(deleted, [ownedA, ownedB]);
  assert.deepEqual([...held], [shared]);

  // Repeated release does not delete any texture again.
  deleted.length = 0;
  assert.throws(
    (): void => release(),
    (error: unknown): boolean => error === removeError,
  );
  assert.deepEqual(deleted, []);
});
