import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { SceneTrack } from "@automovie/gallery";
import { expandSceneTrackBounds } from "./expandSceneTrackBounds";

const Q: number = 23170; // round(32767 · sin 45°): a 90° turn about y

/**
 * Two frames of one one-bone figure, a turned prop with one part and a prop
 * with only its frame.
 */
const TRACK: SceneTrack.ITrack = {
  fps: 1,
  frames: 2,
  orders: [["hips"], ["frame", "part:lid"], ["frame"]],
  values: Int16Array.from([
    ...[1000, 0, 0, 0, 0, 0, 32767],
    ...[0, 0, 5000, 0, Q, 0, Q],
    ...[1000, 0, 0, 0, 0, 0, 32767],
    ...[0, 0, -3000, 0, 0, 0, 32767],
    ...[2000, 1000, 0, 0, 0, 0, 32767],
    ...[0, 0, 5000, 0, Q, 0, Q],
    ...[1000, 2000, 0, 0, 0, 0, 32767],
    ...[0, 0, -3000, 0, 0, 0, 32767],
  ]),
};

describe("expandSceneTrackBounds", () => {
  test("includes a reflected hand that leaves the box of both recorded keys", (): void => {
    // Both joints turn 180° about z. At half time the hand is 0.5 m above
    // the origin, although both recorded poses lie entirely on the x axis.
    const track: SceneTrack.ITrack = {
      fps: 1, frames: 2, orders: [["hand", "upper", "lower"]],
      figures: [{ reflected: true, bones: [
        { bone: "upper", parent: null },
        { bone: "lower", parent: "upper" },
        { bone: "hand", parent: "lower" },
      ] }],
      values: Int16Array.from([
        500, 0, 0, 0, 0, 0, 32767,
        0, 0, 0, 0, 0, 0, 32767,
        300, 0, 0, 0, 0, 0, 32767,
        -500, 0, 0, 0, 0, 32767, 0,
        0, 0, 0, 0, 0, 32767, 0,
        -300, 0, 0, 0, 0, 32767, 0,
      ]),
    };
    const box: THREE.Box3 = new THREE.Box3();
    expandSceneTrackBounds(box, track.values, SceneTrack.prepare(track), 1, new THREE.Matrix4().makeScale(1, -1, 1));
    assert.ok(box.containsPoint(new THREE.Vector3(0, -0.5, 0)));
    // A single chord bound for a half turn adds over a decimetre here.
    // A framed extremum may have at most half a packed unit of excess.
    assert.ok(box.min.y >= -0.5 - 0.5 / SceneTrack.POSITION_SCALE);
  });

  test("bounds reflected bones, prop frames and parts turned by their frame", () => {
    const box: THREE.Box3 = new THREE.Box3();
    // A mirror across x = 0, as a reflection matrix may be.
    const reflect: THREE.Matrix4 = new THREE.Matrix4().makeScale(-1, 1, 1);
    expandSceneTrackBounds(
      box,
      TRACK.values,
      SceneTrack.prepare(TRACK),
      1,
      reflect,
    );
    // Bones at x = -1 and -2 after the mirror; parts at (0, 0 or 2, 4) after a
    // 90° turn about y takes local +x to world -z from the frame at z = 5;
    // the frame-only prop at z = -3.
    const tolerance: number = 1e-9;
    const min: number[] = box.min.toArray();
    const max: number[] = box.max.toArray();
    [-2, 0, -3].forEach((expected: number, i: number): void =>
      assert.ok(Math.abs((min[i] ?? NaN) - expected) < tolerance, `min ${i}: ${min[i]}`),
    );
    [0, 2, 5].forEach((expected: number, i: number): void =>
      assert.ok(Math.abs((max[i] ?? NaN) - expected) < tolerance, `max ${i}: ${max[i]}`),
    );
  });

  test("keeps a box that already holds every recorded position", () => {
    const box: THREE.Box3 = new THREE.Box3(
      new THREE.Vector3(-10, -10, -10),
      new THREE.Vector3(10, 10, 10),
    );
    expandSceneTrackBounds(
      box,
      TRACK.values,
      SceneTrack.prepare(TRACK),
      1,
      new THREE.Matrix4(),
    );
    assert.deepEqual(box.min.toArray(), [-10, -10, -10]);
    assert.deepEqual(box.max.toArray(), [10, 10, 10]);
  });
});
