import type { IAutoMovieMotionHumanPreparedRoot } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import type { IHumanRootTrackKeys } from "./IHumanRootTrackKeys";
import { prepareHumanRootTrack } from "./prepareHumanRootTrack";

function rootKeys(x: number): IHumanRootTrackKeys {
  return {
    start: 2,
    end: 4,
    position: [
      { type: "stop", time: 2, value: { x, y: 3, z: -2 } },
      { type: "stop", time: 4, value: { x: x + 2, y: 3, z: -2 } },
    ],
    rotation: [
      { type: "stop", time: 2, value: { x: 0, y: 0, z: 0, w: 1 } },
    ],
  };
}

test("world position keeps the same minimum-jerk displacement at two offsets", () => {
  const nearer: IAutoMovieMotionHumanPreparedRoot = prepareHumanRootTrack(
    rootKeys(4),
  );
  const farther: IAutoMovieMotionHumanPreparedRoot = prepareHumanRootTrack(
    rootKeys(-124),
  );
  assert.equal(nearer.position.minimumJerk, true);
  assert.equal(farther.position.minimumJerk, true);
  // A two-metre move over two seconds has moving terms 2.5, -1.875 and 0.375.
  assert.deepEqual(nearer.position.coefficients.slice(0, 6), [
    4, 0, 0, 2.5, -1.875, 0.375,
  ]);
  assert.deepEqual(farther.position.coefficients.slice(0, 6), [
    -124, 0, 0, 2.5, -1.875, 0.375,
  ]);
});

test("retains additive and live-frame intent without claiming world displacement", () => {
  const additive: IAutoMovieMotionHumanPreparedRoot = prepareHumanRootTrack({
    ...rootKeys(4),
    blend: "add",
  });
  const live: IAutoMovieMotionHumanPreparedRoot = prepareHumanRootTrack({
    ...rootKeys(4),
    input: "carrier",
  });
  assert.equal(additive.blend, "add");
  assert.equal(live.input, "carrier");
  for (const track of [additive, live]) {
    assert.equal(track.position.minimumJerk, undefined);
    const middle = prepareReadPreparedVector(track.position)(3);
    assert.ok(Math.abs(middle.x - 5) < 1e-12);
    assert.ok(Math.abs(middle.y - 3) < 1e-12);
    assert.ok(Math.abs(middle.z + 2) < 1e-12);
  }
});

test("holds one rotation key at degree zero about its own origin", () => {
  const root: IAutoMovieMotionHumanPreparedRoot = prepareHumanRootTrack(
    rootKeys(4),
  );
  assert.equal("input" in root, false);
  assert.equal("blend" in root, false);
  assert.equal(root.rotation.degree, 0);
  assert.ok(root.rotation.coefficients.every((c: number): boolean => Math.abs(c) < 1e-12));
  assert.deepEqual(root.rotation.origins, [0, 0, 0, 1]);
});
