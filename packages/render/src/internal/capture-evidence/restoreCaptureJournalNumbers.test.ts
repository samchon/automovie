import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { restoreCaptureJournalNumbers } from "./restoreCaptureJournalNumbers";

describe("restoreCaptureJournalNumbers", (): void => {
  interface IContent {
    row: { seconds: number; rank: number | null };
    values: (number | null)[];
  }

  test("puts each spelled number back at its path in place", (): void => {
    // JSON writes -0 as 0 and infinities as null.
    const content: IContent = {
      row: { seconds: 0, rank: null },
      values: [1, null],
    };
    const restored: IContent = restoreCaptureJournalNumbers(content, [
      [["row", "seconds"], "-0"],
      [["row", "rank"], "Infinity"],
      [["values", 1], "-Infinity"],
    ]);
    assert.equal(restored, content);
    assert.equal(Object.is(content.row.seconds, -0), true);
    assert.equal(content.row.rank, Infinity);
    assert.deepEqual(content.values, [1, -Infinity]);
  });

  test("leaves content without spellings unchanged", (): void => {
    assert.deepEqual(restoreCaptureJournalNumbers({ row: { seconds: 2 } }, []), {
      row: { seconds: 2 },
    });
  });
});
