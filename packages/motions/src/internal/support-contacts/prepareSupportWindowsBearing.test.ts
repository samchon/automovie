import assert from "node:assert/strict";
import { test } from "vitest";
import { prepareSupportWindowsBearing } from "./prepareSupportWindowsBearing";

test("names the performer and the region for a self-support", () => {
  assert.deepEqual(
    prepareSupportWindowsBearing({ subject: "lead", params: { stances: [] } })({
      part: "front",
      kind: "bear",
      target: { kind: "self", region: "sternum" },
    }),
    { part: "back", kind: "lie", support: { kind: "person", subject: "lead", region: "sternum" } },
  );
});
