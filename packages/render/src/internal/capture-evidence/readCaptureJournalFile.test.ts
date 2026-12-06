import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readCaptureJournalFile } from "./readCaptureJournalFile";

describe("readCaptureJournalFile", (): void => {
  test("returns the bytes the folder reads", async (): Promise<void> => {
    const bytes: Uint8Array = new Uint8Array([1, 2, 3]);
    assert.equal(
      await readCaptureJournalFile(
        {
          read: async (name: string): Promise<Uint8Array> =>
            name === "a.resume.json" ? bytes : new Uint8Array(0),
        },
        "a.resume.json",
      ),
      bytes,
    );
  });

  test("returns null for any file the folder cannot read", async (): Promise<void> => {
    assert.equal(
      await readCaptureJournalFile(
        {
          read: async (name: string): Promise<Uint8Array> => {
            throw new Error(`${name} is missing`);
          },
        },
        "a.resume.json",
      ),
      null,
    );
  });
});
