import { createCaptureMemory } from "../../../../../tooling/test-runner/src/support/render/capture/createCaptureMemory";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { claimCaptureFolder } from "./claimCaptureFolder";
import type { ICaptureFolder } from "./ICaptureFolder";

/** An opened, unclaimed root folder over the memory, keeping `kept` from a resumed capture. */
function folderOf(memory: createCaptureMemory.IMemory, kept: readonly string[] | null): ICaptureFolder {
  return {
    storage: memory.storage,
    directory: "out",
    round: null,
    compare: null,
    earlier: null,
    reference: null,
    claimed: new Set(),
    written: new Set(),
    kept,
  };
}

describe("claimCaptureFolder", (): void => {
  test("writes a running record listing every name claimed so far, in order", async (): Promise<void> => {
    const memory: createCaptureMemory.IMemory = createCaptureMemory({ "out/.keep": "" });
    const folder: ICaptureFolder = folderOf(memory, null);
    await claimCaptureFolder(folder, ["b.png", "a.png"]);
    assert.deepEqual(JSON.parse(memory.text("out/record.json")), { state: "running", files: ["b.png", "a.png"] });
    await claimCaptureFolder(folder, ["a.png", "c.png"]);
    assert.deepEqual(JSON.parse(memory.text("out/record.json")), { state: "running", files: ["b.png", "a.png", "c.png"] });
  });

  test("deletes the kept files the first claim does not name, before replacing the record", async (): Promise<void> => {
    const memory: createCaptureMemory.IMemory = createCaptureMemory({ "out/a.png": "a", "out/b.png": "b" });
    const folder: ICaptureFolder = folderOf(memory, ["a.png", "b.png"]);
    await claimCaptureFolder(folder, ["b.png"]);
    assert.deepEqual([folder.kept, [...memory.files.keys()]], [null, ["out/b.png", "out/record.json"]]);
    assert.deepEqual(memory.log.slice(0, 2), ["rm out/a.png", "writeFile out/record.json"]);
  });

  test("refuses a name that is not one plain file name, or the record's own", async (): Promise<void> => {
    const folder: ICaptureFolder = folderOf(createCaptureMemory({ "out/.keep": "" }), null);
    for (const name of ["", ".", "..", "a/b", "a\\b", "c:d", "record.json"])
      await assert.rejects(claimCaptureFolder(folder, [name]), new RegExp(`cannot write "${name.replace(/[.\\]/gu, "\\$&")}"`));
  });
});
