import assert from "node:assert/strict";
import { test } from "vitest";

import { tellPartOverlaps } from "./tellPartOverlaps";

test("pairs that are not decided are told apart from those that overlap", (): void => {
  const deep = { first: "car", second: "post", depth: 0.25 };
  const unknown = { first: "car", second: "tail", depth: null };
  assert.deepEqual(tellPartOverlaps("slider", []), []);
  for (const [end, tail] of [[undefined, ""], ["the joint alone", "-at-end"]] as const) {
    const faults = tellPartOverlaps("slider", [unknown, deep, unknown], end);
    assert.deepEqual(
      faults.map(({ code, about, category }) => ({ code, about, category })),
      ["parts-overlap", "parts-undecided"].map((code) => ({
        code: `${code}${tail}`, about: end, category: "warning",
      })),
    );
    assert.match(faults[0]!.message, /"car" and "post".* lie 0\.250 m or more/);
    assert.doesNotMatch(faults[0]!.message, /pairs of its parts/);
    assert.match(faults[1]!.message, /"car" and "tail".* may lie .* could not be decided\. 2 pairs/);
  }
  assert.equal(tellPartOverlaps("slider", [unknown]).length, 1);
});
