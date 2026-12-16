import type { Keypoint } from "@tensorflow-models/pose-detection";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IPhotoPose } from "../../../photo/runtime/structures/IPhotoPose";
import { PHOTO_POSE_SITES } from "./PHOTO_POSE_SITES";
import { readPhotoPose } from "./readPhotoPose";

function sites(): Keypoint[] {
  return PHOTO_POSE_SITES.map(
    (name: string, i: number): Keypoint => ({ name, x: i, y: 2 * i, score: 0.5 }),
  );
}

describe("readPhotoPose", () => {
  it("carries working edge coordinates to photo pixel centres", () => {
    // On a working image at half the photo's width and a third of its height,
    // working edge x = 1 is photo edge 2, the boundary between photo pixels 1
    // and 2, whose centre coordinate is 1.5; working edge y = 2 is photo edge
    // 6, centre coordinate 5.5.
    const pose: IPhotoPose = readPhotoPose(0.9, sites(), 2, 3);
    assert.equal(pose.score, 0.9);
    assert.equal(pose.sites.length, 33);
    assert.deepEqual(pose.sites[1], {
      name: "left_eye_inner",
      x: 1.5,
      y: 5.5,
      visibility: 0.5,
    });
  });

  it("refuses sites out of BlazePose's order or without a score", () => {
    const swapped: Keypoint[] = sites();
    [swapped[11], swapped[12]] = [swapped[12]!, swapped[11]!];
    assert.throws(() => readPhotoPose(1, swapped, 1, 1), /site 11/);
    const unscored: Keypoint[] = sites();
    delete unscored[0]!.score;
    assert.throws(() => readPhotoPose(1, unscored, 1, 1), /site 0/);
    assert.throws(() => readPhotoPose(1, sites().slice(1), 1, 1), /32 sites/);
  });
});
