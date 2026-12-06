import type { IAutoMovieCaptureCompleteRecord } from "@automovie/interface";

import { createCaptureMemory } from "../../../../../tooling/test-runner/src/support/render/capture/createCaptureMemory";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { closeCaptureFolder } from "./closeCaptureFolder";
import type { ICaptureFolder } from "./ICaptureFolder";

/** The metadata of a capture of one cell on one sheet. */
const METADATA: Omit<IAutoMovieCaptureCompleteRecord, "files" | "state"> = {
  subject: { name: "duel", durationSeconds: 4, fps: 10, width: 64, height: 36 },
  revision: "r1",
  request: [],
  budget: { longest: 2048, smallest: 64, reduction: "area" },
  layout: {
    cell: { width: 64, height: 36 },
    caption: 9,
    lines: 1,
    columns: 1,
    rows: 1,
    perSheet: 1,
    sheets: 1,
    reduction: "area",
  },
  times: [],
  windows: [],
  rows: [],
  sheets: ["sheet-0.png"],
  comparison: null,
  video: null,
  section: null,
};

describe("closeCaptureFolder", (): void => {
  test("writes a complete record of the metadata, the written files and itself", async (): Promise<void> => {
    const memory: createCaptureMemory.IMemory = createCaptureMemory({ "out/.keep": "" });
    const folder: ICaptureFolder = {
      storage: memory.storage,
      directory: "out",
      round: null,
      compare: null,
      earlier: null,
      reference: null,
      claimed: new Set(["b.png", "a.png", "c.png"]),
      written: new Set(["b.png", "a.png"]),
      kept: null,
    };
    const record: IAutoMovieCaptureCompleteRecord = await closeCaptureFolder(folder, METADATA);
    // The state leads, the metadata follows in its order, and the files close it.
    const expected: IAutoMovieCaptureCompleteRecord = {
      state: "complete",
      ...METADATA,
      files: ["b.png", "a.png", "record.json"],
    };
    assert.deepEqual(record, expected);
    assert.equal(memory.text("out/record.json"), JSON.stringify(expected, null, 2));
  });
});
