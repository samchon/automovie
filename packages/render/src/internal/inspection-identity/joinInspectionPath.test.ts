import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { joinInspectionPath } from "./joinInspectionPath";

describe("joinInspectionPath", (): void => {
  test("starts a path at its first segment", (): void => {
    assert.equal(joinInspectionPath("", "root"), "root");
  });

  test("appends a segment to a parent path with one slash", (): void => {
    assert.equal(joinInspectionPath("root", "arm"), "root/arm");
    assert.equal(joinInspectionPath("root/arm", "hand"), "root/arm/hand");
  });
});
