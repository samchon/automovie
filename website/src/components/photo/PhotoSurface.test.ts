import assert from "node:assert/strict";
import { test } from "vitest";

import { PHOTO_PERSON_M2 } from "./PHOTO_PERSON_M2";
import { PhotoSurface } from "./PhotoSurface";

test("surface comparison stops before construction and suppresses a late finding after an edit", async () => {
  const reader = new PhotoSurface();
  const input = { parameters: PHOTO_PERSON_M2, views: [] };
  const initial = new AbortController();
  const first = reader.compare(input, initial.signal);
  initial.abort();
  await assert.rejects(first, { name: "AbortError" });
  reader.close();
  // A closed compiler produces a finding without constructing a human.
  const edit = new AbortController();
  const old = reader.compare(input, edit.signal);
  setTimeout(() => edit.abort(new Error("edited")), 0);
  await assert.rejects(old, /edited/u);
  const result = await reader.compare(input, new AbortController().signal);
  assert.equal(result, "error $: The session closed or its compiler bundle changed. Open a fresh compiler session.");
});
