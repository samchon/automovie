import { createCaptureMemory } from "../../../../../tooling/test-runner/src/support/render/capture/createCaptureMemory";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ICaptureFolder } from "./ICaptureFolder";
import { readCaptureFolderFile } from "./readCaptureFolderFile";

/** A round folder over the memory, compared against `reference` when given. */
function folderOf(memory: createCaptureMemory.IMemory, reference: string | null): ICaptureFolder {
  return {
    storage: memory.storage,
    directory: "out/rounds/b",
    round: "b",
    compare: reference === null ? null : "a",
    earlier: reference === null ? null : { rows: [] },
    reference,
    claimed: new Set(),
    written: new Set(),
    kept: null,
  };
}

describe("readCaptureFolderFile", (): void => {
  test("reads from the folder, or with earlier from the compared round's folder", async (): Promise<void> => {
    const memory: createCaptureMemory.IMemory = createCaptureMemory({
      "out/rounds/a/x.txt": "old",
      "out/rounds/b/x.txt": "new",
    });
    const folder: ICaptureFolder = folderOf(memory, "out/rounds/a");
    const decode: (earlier: boolean) => Promise<string> = async (earlier: boolean): Promise<string> =>
      new TextDecoder().decode(await readCaptureFolderFile(folder, "x.txt", earlier));
    assert.deepEqual([await decode(false), await decode(true)], ["new", "old"]);
  });

  test("refuses a name that is not one plain file name, and earlier without a comparison", async (): Promise<void> => {
    const memory: createCaptureMemory.IMemory = createCaptureMemory({ "out/rounds/b/x.txt": "new" });
    const folder: ICaptureFolder = folderOf(memory, null);
    await assert.rejects(readCaptureFolderFile(folder, "../a/x.txt", false), /cannot read "\.\.\/a\/x\.txt"/);
    await assert.rejects(readCaptureFolderFile(folder, "x.txt", true), /compares against no round/);
  });
});
