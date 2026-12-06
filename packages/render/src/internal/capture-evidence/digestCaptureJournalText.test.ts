import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { digestCaptureJournalText } from "./digestCaptureJournalText";

describe("digestCaptureJournalText", (): void => {
  test("digests a text's UTF-8 bytes as a prefixed SHA-256", (): void => {
    assert.equal(
      digestCaptureJournalText("abc"),
      "sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
    assert.equal(
      digestCaptureJournalText(""),
      "sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    );
  });

  test("tells apart texts that differ outside ASCII", (): void => {
    assert.notEqual(digestCaptureJournalText("é"), digestCaptureJournalText("e"));
  });
});
