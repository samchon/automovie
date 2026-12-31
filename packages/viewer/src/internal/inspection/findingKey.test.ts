import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { findingKey } from "./findingKey";

function finding(
  patch: Partial<IAutoMovieInspectionDiagnostics.IFinding> = {},
): IAutoMovieInspectionDiagnostics.IFinding {
  return {
    check: "contact",
    key: "hand",
    code: "penetration",
    paths: ["hero/hand"],
    category: "error",
    confidence: "confirmed",
    message: "It enters.",
    witness: {},
    ...patch,
  };
}

describe("findingKey", (): void => {
  test("distinguishes every reported field and ordered paths without separator collisions", (): void => {
    assert.equal(findingKey(finding()), findingKey(finding()));
    assert.notEqual(findingKey(finding()), findingKey(finding({ check: "other" })));
    assert.notEqual(findingKey(finding()), findingKey(finding({ key: "foot" })));
    assert.notEqual(findingKey(finding()), findingKey(finding({ code: "other" })));
    assert.notEqual(findingKey(finding({ code: undefined })), findingKey(finding({ code: "-" })));
    assert.notEqual(findingKey(finding({ paths: ["a", "b"] })), findingKey(finding({ paths: ["b", "a"] })));
    assert.notEqual(findingKey(finding({ paths: ["a/b"] })), findingKey(finding({ paths: ["a", "b"] })));
    assert.notEqual(findingKey(finding({ paths: ["ab"] })), findingKey(finding({ paths: ["a", "b"] })));
    // Length prefixes keep separators inside fields from colliding with field boundaries.
    assert.notEqual(
      findingKey(finding({ check: "a|b", key: "c" })),
      findingKey(finding({ check: "a", key: "b|c" })),
    );
    assert.notEqual(
      findingKey(finding({ check: "ab", key: "c" })),
      findingKey(finding({ check: "a", key: "bc" })),
    );
    // Fields not in the key do not change the finding identity.
    assert.equal(
      findingKey(finding({ message: "one", witness: { rank: 1 } })),
      findingKey(finding({ message: "two", witness: { rank: 9 } })),
    );
  });
});
