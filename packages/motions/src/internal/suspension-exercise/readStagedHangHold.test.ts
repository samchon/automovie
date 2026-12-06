import type {
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionFrameTargetSite,
} from "@automovie/interface";

import { readStagedHangHold } from "./readStagedHangHold";
import { stagedHangHoldName } from "./stagedHangHoldName";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

const TARGET: IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTargetSite> = {
  type: "offset",
  of: { type: "site", entity: "rope", site: "line" },
  axes: "world",
  transform: {
    position: { x: -0.125, y: 1.5e-7, z: 3 },
    rotation: { x: 0, y: 0.6, z: 0, w: 0.8 },
  },
};

test("recovers the offset a staged name was written from", () => {
  assert.deepEqual(readStagedHangHold("rope", stagedHangHoldName("line", TARGET)), TARGET);
  const own = { ...TARGET, axes: "of" as const };
  assert.deepEqual(readStagedHangHold("rope", stagedHangHoldName("line", own)), own);
});

test("reads no offset from a plain site name or none", () => {
  assert.equal(readStagedHangHold("rope", "line"), undefined);
  assert.equal(readStagedHangHold("rope", undefined), undefined);
});

test("reads no offset from a name the writer would not produce", () => {
  assert.equal(readStagedHangHold("rope", "line@0,1,0:0,0,0,1:sideways"), undefined);
  assert.equal(readStagedHangHold("rope", "line@00,1,0:0,0,0,1:world"), undefined);
  assert.equal(readStagedHangHold("rope", "line@0,1:0,0,0,1:world"), undefined);
});
