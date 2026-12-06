import type { IAutoMovieRetainedWorldRootComparison } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sameWorldRootSource } from "./sameWorldRootSource";

describe("sameWorldRootSource", (): void => {
  const RECORDED: IAutoMovieRetainedWorldRootComparison.ISource = {
    role: "rider",
    entity: "anna",
    rootPath: "anna/root",
    worldFrameSha256: "a".repeat(64),
    manifestSha256: "b".repeat(64),
  };

  test("accepts a sealed source naming every field alike", (): void => {
    assert.equal(
      sameWorldRootSource(RECORDED, {
        role: "rider",
        entity: "anna",
        rootPath: "anna/root",
        worldFrameSha256: "a".repeat(64),
        manifestSha256: "b".repeat(64),
        extra: true,
      }),
      true,
    );
  });

  test("refuses a sealed source differing in any field", (): void => {
    for (const field of [
      "role",
      "entity",
      "rootPath",
      "worldFrameSha256",
      "manifestSha256",
    ])
      assert.equal(
        sameWorldRootSource(RECORDED, { ...RECORDED, [field]: "other" }),
        false,
        field,
      );
  });

  test("refuses a sealed source that is not an object", (): void => {
    assert.equal(sameWorldRootSource(RECORDED, null), false);
    assert.equal(sameWorldRootSource(RECORDED, [RECORDED]), false);
    assert.equal(sameWorldRootSource(RECORDED, "rider"), false);
  });
});
