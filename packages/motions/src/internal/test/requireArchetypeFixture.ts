import assert from "node:assert/strict";

import type { IAutoMovieArchetypeError, IAutoMovieResult } from "@automovie/interface";

/** Read an admitted stock model for a motion test. */
export function requireArchetypeFixture<Model>(
  result: IAutoMovieResult.ISuccess<Model, IAutoMovieArchetypeError>
    | IAutoMovieResult.IFailure<unknown, IAutoMovieArchetypeError>,
): Model {
  assert.ok(
    result.success,
    result.success
      ? undefined
      : result.errors.map((error) => `${error.path}: ${error.reason}`).join("\n"),
  );
  return result.value;
}
