import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSeatedFlatHand } from "./prepareSeatedFlatHand";

describe("prepareSeatedFlatHand", () => {
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0.9, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { rightThumbMetacarpal: [5, -3, 2], spine: [10, 0, 0] },
    limbs: {},
  };

  test("keeps the posture's own joints at share zero without a thumb twist", () => {
    const shown = prepareSeatedFlatHand({ flatThumb: { left: 0, right: 0 } }, "right")(
      posture,
      0,
    );
    assert.deepEqual(shown.joints.spine, [10, 0, 0]);
    assert.deepEqual(shown.joints.rightThumbMetacarpal, [5, -3, 2]);
    assert.equal(shown.root, posture.root);
  });

  test("adds the body's flat-thumb twist in proportion to the share, on that side only", () => {
    const plain = prepareSeatedFlatHand({ flatThumb: { left: 0, right: 0 } }, "right");
    const turned = prepareSeatedFlatHand({ flatThumb: { left: 0, right: 12 } }, "right");
    for (const [share, twist] of [
      [0, 0],
      [0.5, 6],
      [1, 12],
    ] as const) {
      const a = plain(posture, share).joints.rightThumbMetacarpal!;
      const b = turned(posture, share).joints.rightThumbMetacarpal!;
      assert.equal(b[0], a[0]);
      assert.equal(b[1], a[1]);
      assert.ok(Math.abs(b[2] - a[2] - twist) < 1e-12);
    }
    const left = prepareSeatedFlatHand({ flatThumb: { left: 0, right: 12 } }, "left");
    assert.deepEqual(left(posture, 1).joints.rightThumbMetacarpal, [5, -3, 2]);
  });

  test("leaves joints outside the hand untouched at any share", () => {
    const flat = prepareSeatedFlatHand({ flatThumb: { left: 8, right: 8 } }, "left");
    for (const share of [0, 0.3, 1])
      assert.deepEqual(flat(posture, share).joints.spine, [10, 0, 0]);
  });
});
