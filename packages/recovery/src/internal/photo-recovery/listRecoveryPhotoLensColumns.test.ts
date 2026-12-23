import assert from "node:assert/strict";
import { test } from "vitest";

import { listRecoveryPhotoLensColumns } from "./listRecoveryPhotoLensColumns";
import { resolveRecoveryPhotoLensModel } from "./resolveRecoveryPhotoLensModel";

test("groups the free parameters of a lens and leaves out the held ones", (): void => {
  const brown = resolveRecoveryPhotoLensModel("brown");
  assert.deepEqual(listRecoveryPhotoLensColumns({}, brown), {
    names: ["fx", "fy", "skew", "cx", "cy", "k1", "k2", "p1", "p2"],
    columns: [[0], [1], [2], [3], [4], [5], [6], [7], [8]],
  });
  assert.deepEqual(
    listRecoveryPhotoLensColumns({ focal: "shared", held: ["skew", "p1", "p2"] }, brown)?.columns,
    [[0, 1], [3], [4], [5], [6]],
  );
  // A focal length has no starting value to hold, and a pinhole has no k1.
  assert.equal(listRecoveryPhotoLensColumns({ held: ["fx"] }, brown), null);
  assert.equal(listRecoveryPhotoLensColumns({ held: ["k1"] }, resolveRecoveryPhotoLensModel("pinhole")), null);
});
