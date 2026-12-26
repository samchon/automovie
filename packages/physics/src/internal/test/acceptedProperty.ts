import type { IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";

/** Require a measured value with no assumptions or errors. */
export function acceptedProperty(result: IAutoMovieStagingResult<number | null>): number {
  assert.equal(result.success, true);
  assert.equal(result.warnings, undefined);
  assert.ok(result.value !== null);
  return result.value;
}
