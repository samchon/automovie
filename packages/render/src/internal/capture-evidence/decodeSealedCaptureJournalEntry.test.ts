import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { decodeSealedCaptureJournalEntry } from "./decodeSealedCaptureJournalEntry";

describe("decodeSealedCaptureJournalEntry", (): void => {
  test("decodes an object with a string seal and an object entry", (): void => {
    assert.deepEqual(
      decodeSealedCaptureJournalEntry('{"seal":"sha256:x","entry":{"identity":"i"}}'),
      { seal: "sha256:x", entry: { identity: "i" } },
    );
  });

  test("returns null for text that is not JSON", (): void => {
    assert.equal(decodeSealedCaptureJournalEntry("{"), null);
    assert.equal(decodeSealedCaptureJournalEntry(""), null);
  });

  test("returns null for JSON that is not a sealed entry", (): void => {
    for (const text of [
      "null",
      "7",
      '"seal"',
      '{"entry":{}}',
      '{"seal":1,"entry":{}}',
      '{"seal":"s","entry":null}',
      '{"seal":"s","entry":"e"}',
    ])
      assert.equal(decodeSealedCaptureJournalEntry(text), null, text);
  });
});
