import { createCaptureMemory } from "../../../../../tooling/test-runner/src/support/render/capture/createCaptureMemory";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ICaptureFolder } from "./ICaptureFolder";
import { writeCaptureFolder } from "./writeCaptureFolder";

describe("writeCaptureFolder", (): void => {
  test("writes a claimed file and remembers it as written, and refuses an unclaimed one", async (): Promise<void> => {
    const memory: createCaptureMemory.IMemory = createCaptureMemory({ "round/.keep": "" });
    const folder: ICaptureFolder = {
      storage: memory.storage,
      directory: "round",
      round: "round",
      compare: null,
      earlier: null,
      reference: null,
      claimed: new Set(["a.txt", "b.bin"]),
      written: new Set(),
      kept: null,
    };
    await writeCaptureFolder(folder, "b.bin", new Uint8Array([1, 2]));
    await writeCaptureFolder(folder, "a.txt", "hello");
    assert.deepEqual(
      [[...folder.written], [...(memory.files.get("round/b.bin") ?? [])], memory.text("round/a.txt")],
      [["b.bin", "a.txt"], [1, 2], "hello"],
    );
    await assert.rejects(writeCaptureFolder(folder, "c.txt", "x"), /wrote c\.txt without claiming it/);
    assert.equal(memory.files.has("round/c.txt"), false);
  });
});
