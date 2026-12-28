import assert from "node:assert/strict";
import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type { IAutoMovieRecoveryError } from "../contracts";

/** Assert that the recovery operation produced its success value. */
export function requireRecoveryValue<Value, Fallback>(
  result: IAutoMovieResult<Value, IAutoMovieRecoveryError, Fallback>,
): Value {
  assert.ok(result.success, result.success ? undefined : result.errors.map(({ reason }): string => reason).join("\n"));
  return result.value;
}
