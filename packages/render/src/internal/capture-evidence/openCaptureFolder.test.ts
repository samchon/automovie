import { createCaptureMemory } from "../../../../../tooling/test-runner/src/support/render/capture/createCaptureMemory";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ICaptureFolder } from "./ICaptureFolder";
import { openCaptureFolder } from "./openCaptureFolder";

/** A finished round that recorded no cells. */
const FINISHED: string = JSON.stringify({ state: "complete", files: ["record.json"], rows: [] });

describe("openCaptureFolder", (): void => {
  test("opens the root, or a round beneath it, empty and unclaimed", async (): Promise<void> => {
    const memory: createCaptureMemory.IMemory = createCaptureMemory();
    const root: ICaptureFolder = await openCaptureFolder({ storage: memory.storage, root: "out/duel//", round: null, compare: null });
    assert.deepEqual(
      [root.directory, root.round, root.reference, root.earlier, [...root.claimed], [...root.written], root.kept],
      ["out/duel", null, null, null, [], [], null],
    );
    const round: ICaptureFolder = await openCaptureFolder({ storage: memory.storage, root: "out/duel", round: "b", compare: null });
    assert.equal(round.directory, "out/duel/rounds/b");
    assert.deepEqual(await memory.storage.readdir("out/duel/rounds"), ["b"]);
  });

  test("reads the compared round's admitted observations", async (): Promise<void> => {
    const memory: createCaptureMemory.IMemory = createCaptureMemory({ "out/duel/rounds/a/record.json": FINISHED });
    const folder: ICaptureFolder = await openCaptureFolder({ storage: memory.storage, root: "out/duel", round: "b", compare: "a" });
    assert.deepEqual([folder.compare, folder.reference, folder.earlier], ["a", "out/duel/rounds/a", { rows: [] }]);
  });

  test("deletes the previous capture's files, or with resume keeps them for the first claim", async (): Promise<void> => {
    const seed: Record<string, string> = {
      "out/duel/record.json": JSON.stringify({ state: "running", files: ["a.png", "b.png"] }),
      "out/duel/a.png": "a",
      "out/duel/b.png": "b",
    };
    const fresh: createCaptureMemory.IMemory = createCaptureMemory(seed);
    await openCaptureFolder({ storage: fresh.storage, root: "out/duel", round: null, compare: null });
    assert.deepEqual([...fresh.files.keys()], ["out/duel/record.json"]);

    const resumed: createCaptureMemory.IMemory = createCaptureMemory(seed);
    const folder: ICaptureFolder = await openCaptureFolder({
      storage: resumed.storage,
      root: "out/duel",
      round: null,
      compare: null,
      resume: true,
    });
    assert.deepEqual([folder.kept, resumed.files.size], [["a.png", "b.png"], 3]);
  });

  test("leaves the rounds folder of the root alone", async (): Promise<void> => {
    const memory: createCaptureMemory.IMemory = createCaptureMemory({ "out/duel/rounds/a/record.json": FINISHED });
    await openCaptureFolder({ storage: memory.storage, root: "out/duel", round: null, compare: null });
    assert.ok(memory.files.has("out/duel/rounds/a/record.json"));
  });

  test("refuses before deleting anything", async (): Promise<void> => {
    const memory: createCaptureMemory.IMemory = createCaptureMemory({
      "out/duel/rounds/r/record.json": JSON.stringify({ state: "running", files: [] }),
      "out/stray/x.png": "x",
      "out/stray/y.txt": "y",
      "out/bad/record.json": "{",
      "out/odd/record.json": JSON.stringify({ state: "paused" }),
    });
    const before: string[] = [...memory.files.keys()];
    await assert.rejects(openCaptureFolder({ storage: memory.storage, root: "/", round: null, compare: null }), /root cannot be empty/);
    await assert.rejects(
      openCaptureFolder({ storage: memory.storage, root: "out/duel", round: "a", compare: "a" }),
      /round "a" cannot be compared against itself/,
    );
    await assert.rejects(
      openCaptureFolder({ storage: memory.storage, root: "out/duel", round: "b", compare: "missing" }),
      /No finished round "missing"/,
    );
    await assert.rejects(
      openCaptureFolder({ storage: memory.storage, root: "out/duel", round: "b", compare: "r" }),
      /No finished round "r"/,
    );
    await assert.rejects(
      openCaptureFolder({ storage: memory.storage, root: "out/stray", round: null, compare: null }),
      /holds files no capture wrote, so it is left alone: x\.png, y\.txt/,
    );
    await assert.rejects(
      openCaptureFolder({ storage: memory.storage, root: "out/bad", round: null, compare: null }),
      /out\/bad\/record\.json is not a capture record/,
    );
    await assert.rejects(
      openCaptureFolder({ storage: memory.storage, root: "out/odd", round: null, compare: null }),
      /out\/odd\/record\.json is not a capture record/,
    );
    assert.deepEqual([...memory.files.keys()], before);
  });

  test("refuses output sharing the compared round's real folder or naming another round", async (): Promise<void> => {
    const memory: createCaptureMemory.IMemory = createCaptureMemory({ "out/duel/rounds/a/record.json": FINISHED });
    // Every round resolves to `a`, as a link from `b` to `a` would.
    const linked: createCaptureMemory.IMemory["storage"] = {
      ...memory.storage,
      realpath: async (path: string): Promise<string> => path.replace(/rounds\/\w+$/u, "rounds/a"),
    };
    await assert.rejects(
      openCaptureFolder({ storage: linked, root: "out/duel", round: "b", compare: "a" }),
      /compared round "a" share the same folder: out\/duel\/rounds\/a/,
    );
    await assert.rejects(
      openCaptureFolder({ storage: linked, root: "out/duel", round: "c", compare: null }),
      /round "c" refers to existing round "a"/,
    );
  });
});
