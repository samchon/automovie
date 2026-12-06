import { assert, describe, test } from "../../../../../test/src/support/unit";
import { captureJournalEntryName } from "./captureJournalEntryName";

describe("captureJournalEntryName", (): void => {
  test("names a cell's entry beside its still", (): void => {
    assert.equal(captureJournalEntryName({ name: "cell_0003" }), "cell_0003.resume.json");
  });
});
