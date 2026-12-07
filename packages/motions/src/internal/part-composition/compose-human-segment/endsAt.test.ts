import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { HANDOFF } from "./HANDOFF";
import { endsAt } from "./endsAt";

describe("endsAt", () => {
  test("matches a played overlay's end within the handoff", () => {
    assert.equal(endsAt({ entryTime: 1, end: 2 }, 2), true);
    assert.equal(endsAt({ entryTime: 1, end: 2 }, 2 + HANDOFF / 2), true);
    assert.equal(endsAt({ entryTime: 1, end: 2 }, 2 + 2 * HANDOFF), false);
  });

  test("matches no overlay that never played", () => {
    assert.equal(endsAt({ entryTime: 2, end: 2 }, 2), false);
  });
});
