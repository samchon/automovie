import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryCameraMapInput } from "@automovie/interface";

import { createRecoveryMapInput } from "../test/recovery/createRecoveryMapInput";
import { openRecoveryCameraMap } from "./openRecoveryCameraMap";

describe("openRecoveryCameraMap", (): void => {
  test("keeps every given limit and opens those of the whole run", (): void => {
    const input: IAutoMovieRecoveryCameraMapInput = { ...createRecoveryMapInput(1, 1), seedViews: [2, 0] };
    const { budget, schema, ...rest } = openRecoveryCameraMap(input);
    const { budget: given, schema: named, ...source } = input;
    assert.deepEqual(rest, source);
    assert.notEqual(schema, named);
    for (const [limit, value] of Object.entries(budget))
      assert.equal(value, limit in given ? given[limit as keyof typeof given] : Number.MAX_SAFE_INTEGER, limit);
  });
});
