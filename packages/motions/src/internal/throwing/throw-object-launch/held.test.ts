import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { held } from "./held";

describe("held", () => {
  test("grips the thrown prop in the throwing hand from the start to the release share", () => {
    assert.deepEqual(held("ball", "left", 0.4), [
      {
        part: "leftHand",
        kind: "grip",
        start: 0,
        end: 0.4,
        support: { kind: "prop", subject: "ball" },
      },
    ]);
  });

  test("grips nothing for an empty-handed throw", () => {
    assert.deepEqual(held(undefined, "right", 0.4), []);
  });
});
