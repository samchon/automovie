import assert from "node:assert/strict";
import { test } from "vitest";

import { ORIGIN } from "../../reference-frames/ORIGIN";
import type { IContactKey } from "./IContactKey";
import { pushGripStops } from "./pushGripStops";

test("a static release needs no new arm fit, but a returning shoulder does", (): void => {
  function key(time: number, pitch: number = 0): IContactKey {
    return {
      time,
      frame: ORIGIN,
      pose: { skeleton: "human", root: null, joints: [] },
      posture: {
        root: { ...ORIGIN.position },
        pitch, yaw: 0, roll: 0, limbs: {},
        joints: { spine: [1, 0, 0] },
      },
    };
  }
  const travel: IContactKey[] = [key(0), key(1)];
  const release: IContactKey = key(2);
  const stops: IContactKey[] = [...travel, release];
  const held: IContactKey[] = [...travel, key(1.5), release];
  assert.equal(pushGripStops(travel, travel, 1), travel);
  assert.deepEqual(pushGripStops(stops, held, 1).map(({ time }) => time), [0, 1]);
  assert.equal(held.length, 4);
  held[2] = key(1.5, 5);
  assert.equal(pushGripStops(stops, held, 1), stops);
  held[2] = key(1.5);
  release.posture.joints.spine = [1, 0, 1];
  assert.equal(pushGripStops(stops, held, 1), stops);
});
