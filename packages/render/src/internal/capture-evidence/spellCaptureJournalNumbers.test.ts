import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { spellCaptureJournalNumbers } from "./spellCaptureJournalNumbers";

describe("spellCaptureJournalNumbers", (): void => {
  test("spells every negative zero and infinity with its path", (): void => {
    assert.deepEqual(
      spellCaptureJournalNumbers({
        row: { index: 0, seconds: -0, rank: Infinity },
        diagnostics: { values: [1, -Infinity, [0, -0]] },
      }),
      [
        [["row", "seconds"], "-0"],
        [["row", "rank"], "Infinity"],
        [["diagnostics", "values", 1], "-Infinity"],
        [["diagnostics", "values", 2, 1], "-0"],
      ],
    );
  });

  test("spells nothing JSON writes faithfully", (): void => {
    assert.deepEqual(
      spellCaptureJournalNumbers({ row: { index: 0, seconds: 1.5, name: null } }),
      [],
    );
  });

  test("emits independent path snapshots across sibling subtrees while traversing with one path stack", (): void => {
    const deep: Record<string, unknown> = {
      clean: Array.from({ length: 120 }, (_, i) => ({ id: i, x: i * 0.5 })),
      first: { nested: [-0, 1, Infinity] },
      second: { nested: [-Infinity, 2, -0] },
    };
    const spelled = spellCaptureJournalNumbers(deep);
    assert.deepEqual(spelled, [
      [["first", "nested", 0], "-0"],
      [["first", "nested", 2], "Infinity"],
      [["second", "nested", 0], "-Infinity"],
      [["second", "nested", 2], "-0"],
    ]);
    // Returned path snapshots are distinct arrays (stack push/pop did not alias them).
    assert.notEqual(spelled[0]![0], spelled[1]![0]);
    assert.notEqual(spelled[0]![0], spelled[2]![0]);
  });
});
