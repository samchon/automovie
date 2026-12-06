import { createCaptureMemory } from "../../../../../tooling/test-runner/src/support/render/capture/createCaptureMemory";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readCaptureRecordFile } from "./readCaptureRecordFile";

describe("readCaptureRecordFile", (): void => {
  test("parses the file's JSON", async (): Promise<void> => {
    const memory: createCaptureMemory.IMemory = createCaptureMemory({ "out/record.json": '{"state":"running","files":["a.png"]}' });
    assert.deepEqual(await readCaptureRecordFile(memory.storage, "out/record.json"), { state: "running", files: ["a.png"] });
  });

  test("refuses text that is not JSON with the parse error as its cause, and passes a missing file's error on", async (): Promise<void> => {
    const memory: createCaptureMemory.IMemory = createCaptureMemory({ "out/record.json": "{" });
    await assert.rejects(
      readCaptureRecordFile(memory.storage, "out/record.json"),
      (error: unknown): boolean =>
        error instanceof Error &&
        error.message === "out/record.json is not a capture record" &&
        error.cause instanceof SyntaxError,
    );
    await assert.rejects(readCaptureRecordFile(memory.storage, "out/none.json"), /ENOENT: no such file out\/none\.json/);
  });
});
