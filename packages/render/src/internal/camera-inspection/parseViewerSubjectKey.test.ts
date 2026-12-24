import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRenderViewerSubject } from "../../index";
import { formatViewerSubjectKey } from "./formatViewerSubjectKey";
import { parseViewerSubjectKey } from "./parseViewerSubjectKey";

describe("parseViewerSubjectKey", (): void => {
  test("splits the kind at the first colon and the revision at the last @", (): void => {
    const cases: readonly (readonly [string, IAutoMovieRenderViewerSubject])[] = [
      ["mesh:x", { kind: "mesh", id: "x", revision: null }],
      ["model:hero@r2", { kind: "model", id: "hero", revision: "r2" }],
      ["part:a@b@c", { kind: "part", id: "a@b", revision: "c" }],
      // Only the first colon is the kind boundary.
      ["instance-set:crowd:7", { kind: "instance-set", id: "crowd:7", revision: null }],
    ];
    for (const [key, subject] of cases)
      assert.deepEqual(parseViewerSubjectKey(key), subject, key);
  });

  test("reads back every kind, id and revision a subject can have", (): void => {
    const cases: readonly (readonly [IAutoMovieRenderViewerSubject, string])[] = [
      [{ kind: "part", id: "a@b", revision: null }, "part:a%40b"],
      [{ kind: "model", id: "100%/x", revision: "r@2" }, "model:100%25/x@r%402"],
      [{ kind: "storm:eye", id: "north:1", revision: null }, "storm%3Aeye:north:1"],
    ];
    for (const [subject, key] of cases) {
      assert.equal(formatViewerSubjectKey(subject), key);
      assert.deepEqual(parseViewerSubjectKey(key), subject);
    }
  });

  test("refuses a key without kind, an empty id or an empty revision", (): void => {
    const cases: readonly (readonly [string, RegExp])[] = [
      ["hero", /subject key "hero" names no kind/u],
      [":x", /subject key ":x" names no kind/u],
      ["model:", /subject key "model:" names no id after its kind/u],
      ["model:@r2", /subject key "model:@r2" names no id after its kind/u],
      ["model:x@", /subject key "model:x@" ends in an empty revision/u],
    ];
    for (const [key, message] of cases)
      assert.throws((): unknown => parseViewerSubjectKey(key), message, key);
  });
});
