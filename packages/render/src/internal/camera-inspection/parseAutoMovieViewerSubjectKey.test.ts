import { assert, describe, test } from "../../../../../test/src/support/unit";
import type { IAutoMovieRenderViewerSubject } from "../../index";
import { parseAutoMovieViewerSubjectKey } from "./parseAutoMovieViewerSubjectKey";

describe("parseAutoMovieViewerSubjectKey", (): void => {
  test("splits the kind at the first colon and the revision at the last @", (): void => {
    const cases: readonly (readonly [string, IAutoMovieRenderViewerSubject])[] = [
      ["mesh:x", { kind: "mesh", id: "x", revision: null }],
      ["model:hero@r2", { kind: "model", id: "hero", revision: "r2" }],
      ["part:a@b@c", { kind: "part", id: "a@b", revision: "c" }],
      // Only the first colon is the kind boundary.
      ["instance-set:crowd:7", { kind: "instance-set", id: "crowd:7", revision: null }],
    ];
    for (const [key, subject] of cases)
      assert.deepEqual(parseAutoMovieViewerSubjectKey(key), subject, key);
  });

  test("refuses a key without kind, with an unknown kind, an empty id or an empty revision", (): void => {
    const cases: readonly (readonly [string, RegExp])[] = [
      ["hero", /subject key "hero" names no kind/u],
      ["thing:x", /subject key "thing:x" names unknown kind "thing"; known kinds are built-environment, /u],
      ["model:", /subject key "model:" names no id after its kind/u],
      ["model:@r2", /subject key "model:@r2" names no id after its kind/u],
      ["model:x@", /subject key "model:x@" ends in an empty revision/u],
    ];
    for (const [key, message] of cases)
      assert.throws((): unknown => parseAutoMovieViewerSubjectKey(key), message, key);
  });
});
