import assert from "node:assert/strict";

import { readCaptureHostOptions } from "../../../../packages/cli/src/internal/capture/readCaptureHostOptions";
import { readRenderOptions } from "../../../../packages/cli/src/internal/render/readRenderOptions";

/** Verify that capture and video keep the draw budget out of the image request. */
export function verifyCapturePageBudget(): void {
  for (const read of [readCaptureHostOptions, readRenderOptions]) {
    for (const [raw, timeout] of [
      [undefined, 120_000],
      ["1", 1],
      ["2147483647", 2_147_483_647],
      ["600000", 600_000],
    ] as const) {
      const input = new Map([
        ["module", "src/scene.ts"],
        ["subject", "opening"],
      ]);
      if (raw !== undefined) input.set("timeout-ms", raw);
      const host = read(input);
      assert.equal(host.timeout, timeout);
      assert.deepEqual([...host.request], [["subject", "opening"]]);
      assert.equal(input.get("timeout-ms"), raw);
    }
  }
}
