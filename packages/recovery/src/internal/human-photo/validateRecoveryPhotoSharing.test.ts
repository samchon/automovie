import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { validateRecoveryPhotoSharing } from "./validateRecoveryPhotoSharing";

describe("validateRecoveryPhotoSharing", (): void => {
  test("admits static and moving multi-view camera rigs with strict (P, F, U) sharing", (): void => {
    const staticRig = validateRecoveryPhotoSharing({
      persons: 2,
      frames: 10,
      views: 3,
      identityAxes: [2, 1, 1],
      frameAxes: [2, 10, 1],
      cameraAxes: [1, 1, 3],
    });
    assert.ok(staticRig.success);

    const movingRig = validateRecoveryPhotoSharing({
      persons: 1,
      frames: 5,
      views: 2,
      identityAxes: [1, 1, 1],
      frameAxes: [1, 5, 1],
      cameraAxes: [1, 5, 2],
    });
    assert.ok(movingRig.success);
  });

  test("refuses view-varying identity, view-varying pose, or person-dependent cameras", (): void => {
    const broken = validateRecoveryPhotoSharing({
      persons: 2,
      frames: 4,
      views: 3,
      identityAxes: [2, 1, 3],
      frameAxes: [2, 4, 3],
      cameraAxes: [2, 2, 1],
    });
    assert.ok(!broken.success);
    assert.equal(broken.value, null);
    assert.deepEqual(
      broken.errors.map((e) => e.path),
      ["$input.identityAxes", "$input.frameAxes", "$input.cameraAxes"],
    );
  });
});
