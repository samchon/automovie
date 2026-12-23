import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { matchInspectionPath } from "./matchInspectionPath";
import { selectInspectionPath } from "./selectInspectionPath";

const PATHS: readonly string[] = [
  "", "hero", "hero/hero", "stage/hero", "hero2", "pipe*2", "pipe12", "bolt, left", "a=b", "x;y", "50%", "n:1@2", "!top", " pad ", "**", "문/손잡이",
];

describe("selectInspectionPath", (): void => {
  test("selects the objects at one path and nothing else, whatever the names hold", (): void => {
    for (const path of PATHS)
      assert.deepEqual(
        PATHS.filter((other: string): boolean =>
          matchInspectionPath(other, selectInspectionPath(path, false)),
        ),
        [path],
        path,
      );
  });

  test("adds what is beneath a path, and nothing to the empty one", (): void => {
    function under(path: string): string[] {
      return PATHS.filter((other: string): boolean =>
        matchInspectionPath(other, selectInspectionPath(path, true)),
      );
    }
    assert.deepEqual(under("hero"), ["hero", "hero/hero"]);
    assert.deepEqual(under(""), [""]);
  });

  test("keeps no separator bare inside a list", (): void => {
    assert.equal(selectInspectionPath("a, b;c", true), "!a%2C%20b%3Bc/**");
    assert.equal(selectInspectionPath("50%*", false), "!50%25%2A");
  });
});
