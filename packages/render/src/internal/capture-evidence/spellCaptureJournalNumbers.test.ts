import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
});
