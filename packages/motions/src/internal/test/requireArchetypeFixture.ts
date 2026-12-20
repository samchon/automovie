import type { IAutoMovieArchetypeError, IAutoMovieResult } from "@automovie/interface";
import assert from "node:assert/strict";

export function requireArchetypeFixture<Value>(
  result: IAutoMovieResult<Value, IAutoMovieArchetypeError, null>,
): Value {
  if (!result.success)
    assert.fail(result.errors.map((error) => JSON.stringify(error)).join("\n"));
  return result.value;
}
