import assert from "node:assert/strict";

import type { IAutoMovieArchetypeError, IAutoMovieValidation } from "@automovie/interface";

/** Read an admitted stock model for a motion test. */
export function requireArchetypeFixture<Model>(
  result: IAutoMovieValidation<Model, IAutoMovieArchetypeError>,
): Model {
  assert.ok(
    result.success,
    result.success
      ? undefined
      : result.errors.map((error) => `${error.path}: ${error.reason}`).join("\n"),
  );
  return result.data;
}
