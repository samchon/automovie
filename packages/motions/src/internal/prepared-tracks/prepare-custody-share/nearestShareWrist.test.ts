import assert from "node:assert/strict";
import { AutoMovieCoreRigidTransform } from "@automovie/core";
import { vclose } from "@automovie/config";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import { test } from "vitest";

import { nearestShareWrist } from "./nearestShareWrist";

test("a cylindrical wrist turns toward the shoulder without sliding along the shaft", () => {
  const wrist: IAutoMovieRigidTransform = {
    position: { x: 1, y: 2, z: 1 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const contact: IAutoMovieVector3 = { x: -1, y: -1, z: 0 };
  const axis: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const turned: IAutoMovieRigidTransform = nearestShareWrist(
    wrist, contact, axis, { x: 0, y: -1, z: 4 },
  );
  assert.ok(vclose(turned.position, { x: 0, y: 2, z: 2 }, 8 * Number.EPSILON));
  assert.ok(vclose(AutoMovieCoreRigidTransform.preparePoint(turned)(contact),
    { x: 0, y: 1, z: 1 }, 8 * Number.EPSILON));
  assert.equal(nearestShareWrist(wrist, contact, axis, { x: 0, y: 4, z: 1 }), wrist);
});
