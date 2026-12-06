import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRenderViewerSubject } from "../../index";
import { formatViewerSubjectKey } from "./formatViewerSubjectKey";
import { parseViewerSubjectKey } from "./parseViewerSubjectKey";

describe("formatViewerSubjectKey", (): void => {
  test("writes kind:id, adding @revision only when one is given", (): void => {
    const cases: readonly (readonly [IAutoMovieRenderViewerSubject, string])[] = [
      [{ kind: "model", id: "hero", revision: null }, "model:hero"],
      [{ kind: "built-environment", id: "town", revision: "r2" }, "built-environment:town@r2"],
      // An id may carry @ when a revision follows it.
      [{ kind: "part", id: "a@b", revision: "c" }, "part:a@b@c"],
    ];
    for (const [subject, key] of cases) {
      assert.equal(formatViewerSubjectKey(subject), key);
      // Each documented round-trip shape parses back to the same subject.
      assert.deepEqual(parseViewerSubjectKey(key), subject, key);
    }
  });
});
