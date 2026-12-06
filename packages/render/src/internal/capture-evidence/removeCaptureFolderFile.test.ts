import { createCaptureMemory } from "../../../../../tooling/test-runner/src/support/render/capture/createCaptureMemory";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ICaptureFolder } from "./ICaptureFolder";
import { removeCaptureFolderFile } from "./removeCaptureFolderFile";

describe("removeCaptureFolderFile", (): void => {
  test("deletes a claimed file, forgets it as written, and refuses an unclaimed one", async (): Promise<void> => {
    const memory: createCaptureMemory.IMemory = createCaptureMemory({ "out/a.png": "a", "out/b.png": "b" });
    const folder: ICaptureFolder = {
      storage: memory.storage,
      directory: "out",
      round: null,
      compare: null,
      earlier: null,
      reference: null,
      claimed: new Set(["a.png", "c.png"]),
      written: new Set(["a.png"]),
      kept: null,
    };
    await removeCaptureFolderFile(folder, "a.png");
    // A claimed file never written is no error.
    await removeCaptureFolderFile(folder, "c.png");
    assert.deepEqual([[...folder.written], [...memory.files.keys()]], [[], ["out/b.png"]]);
    await assert.rejects(removeCaptureFolderFile(folder, "b.png"), /removed b\.png without claiming it/);
    assert.ok(memory.files.has("out/b.png"));
  });
});
