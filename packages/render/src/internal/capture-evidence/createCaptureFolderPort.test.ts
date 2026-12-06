import type { IAutoMovieCaptureStorage } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createCaptureFolderPort } from "./createCaptureFolderPort";
import type { ICaptureFolder } from "./ICaptureFolder";

const folder: ICaptureFolder = {
  storage: {} as IAutoMovieCaptureStorage,
  directory: "out/rounds/b",
  round: "b",
  compare: "a",
  earlier: null,
  reference: null,
  claimed: new Set<string>(),
  written: new Set<string>(),
  kept: null,
};

describe("createCaptureFolderPort", (): void => {
  test("exposes the folder's round names and comparison", (): void => {
    const port = createCaptureFolderPort(folder);
    assert.equal(port.round, "b");
    assert.equal(port.compare, "a");
    assert.equal(port.earlier, null);
  });

  test("acts on the same folder: a claim of a foreign path rejects before it records a name", async (): Promise<void> => {
    const port = createCaptureFolderPort(folder);
    await assert.rejects(port.claim(["nested/file.png"]));
    assert.equal(folder.claimed.size, 0);
  });
});
