import type { IAutoMovieRetainedWorldRootComparison } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitWorldRootSide } from "./admitWorldRootSide";
import { worldRootSha256 } from "./worldRootSha256";

describe("admitWorldRootSide", (): void => {
  /** An input over the given record and manifest bytes, reading nothing. */
  function input(
    record: Uint8Array | null,
    manifest: Uint8Array | null,
    manifestSha256: string,
  ): IAutoMovieRetainedWorldRootComparison.IInput {
    return {
      record,
      manifest,
      manifestSha256,
      cellIndex: 0,
      readSource: async (): Promise<Uint8Array | null> => null,
      readStill: async (): Promise<Uint8Array | null> => null,
    };
  }

  const RECORD: Uint8Array = new TextEncoder().encode("{}");

  test("names a missing record before a missing manifest", async (): Promise<void> => {
    assert.deepEqual(await admitWorldRootSide(input(null, null, ""), "earlier", undefined), {
      success: false,
      type: "missing",
      side: "earlier",
      reason: "record",
    });
    assert.deepEqual(await admitWorldRootSide(input(RECORD, null, ""), "current", undefined), {
      success: false,
      type: "missing",
      side: "current",
      reason: "manifest",
    });
  });

  test("names a manifest whose bytes no longer hash to the sealed digest stale", async (): Promise<void> => {
    const manifest: Uint8Array = new TextEncoder().encode('{"version":1}');
    assert.deepEqual(
      await admitWorldRootSide(input(RECORD, manifest, "0".repeat(64)), "earlier", undefined),
      { success: false, type: "stale", side: "earlier", reason: "manifest" },
    );
  });

  test("refuses a manifest of another version or without a record digest", async (): Promise<void> => {
    for (const text of ['{"version":2,"recordSha256":"' + "a".repeat(64) + '"}', '{"version":1}', "[]"]) {
      const manifest: Uint8Array = new TextEncoder().encode(text);
      assert.deepEqual(
        await admitWorldRootSide(input(RECORD, manifest, worldRootSha256(manifest)), "earlier", undefined),
        { success: false, type: "unsupported", side: "earlier", reason: "manifest" },
        text,
      );
    }
  });

  test("names a record whose bytes no longer hash to the manifest's digest stale", async (): Promise<void> => {
    const manifest: Uint8Array = new TextEncoder().encode(
      JSON.stringify({ version: 1, recordSha256: "a".repeat(64) }),
    );
    assert.deepEqual(
      await admitWorldRootSide(input(RECORD, manifest, worldRootSha256(manifest)), "current", undefined),
      { success: false, type: "stale", side: "current", reason: "record" },
    );
  });

  test("refuses a record the capture record reader does not admit", async (): Promise<void> => {
    const manifest: Uint8Array = new TextEncoder().encode(
      JSON.stringify({ version: 1, recordSha256: worldRootSha256(RECORD) }),
    );
    assert.deepEqual(
      await admitWorldRootSide(input(RECORD, manifest, worldRootSha256(manifest)), "earlier", undefined),
      { success: false, type: "unsupported", side: "earlier", reason: "record" },
    );
  });
});
