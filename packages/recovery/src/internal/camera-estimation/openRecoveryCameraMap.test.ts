import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryCameraMapInput } from "@automovie/interface";

import { createRecoveryMapInput } from "../test/recovery/createRecoveryMapInput";
import { openRecoveryCameraMap } from "./openRecoveryCameraMap";

describe("openRecoveryCameraMap", (): void => {
  test("changes nothing but the schema", (): void => {
    const input: IAutoMovieRecoveryCameraMapInput = { ...createRecoveryMapInput(1, 1), seedViews: [2, 0] };
    assert.deepEqual(openRecoveryCameraMap(input), { ...input, schema: "automovie-recovery-camera-scene-input-v1" });
  });
});
