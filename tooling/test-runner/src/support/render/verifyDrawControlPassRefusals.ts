import assert from "node:assert/strict";

import { admitDrawControlPasses } from "../../../../../packages/render/src/internal/draw-session/admitDrawControlPasses";

/** Verify that the owner names duplicate, unknown and beauty passes independently. */
export function verifyDrawControlPassRefusals(): void {
  assert.throws(
    () => admitDrawControlPasses(["mask", "mask"]),
    /"mask" is named twice/u,
  );
  assert.throws(
    () => admitDrawControlPasses(["faces"]),
    /"faces" is not a guide pass/u,
  );
  assert.throws(
    () => admitDrawControlPasses(["pose", "beauty"]),
    /"beauty" is the film itself/u,
  );
}
