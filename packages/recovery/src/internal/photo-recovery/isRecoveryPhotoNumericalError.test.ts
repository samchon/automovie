import assert from "node:assert/strict";
import { test } from "vitest";

import { isRecoveryPhotoNumericalError } from "./isRecoveryPhotoNumericalError";
import { recoveryPhotoNumericalError } from "./recoveryPhotoNumericalError";

test("distinguishes owned numerical conditions from programming errors", (): void => {
  assert.ok(isRecoveryPhotoNumericalError(recoveryPhotoNumericalError("unrepresentable")));
  assert.ok(!isRecoveryPhotoNumericalError(new Error("photo-board: unrelated")));
  assert.ok(!isRecoveryPhotoNumericalError(new TypeError("camera-map: unrelated")));
  assert.ok(!isRecoveryPhotoNumericalError(new RangeError("Adjacent binary64 unrelated")));
});
