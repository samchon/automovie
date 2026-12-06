import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { IWalkReachStance } from "../../locomotion/IWalkReachStance";
import { WALK_REACH_CLAIM } from "../../locomotion/WALK_REACH_CLAIM";
import type { ISide } from "./ISide";
import { claim } from "./claim";

function side(named: number | undefined): ISide {
  return {
    joint: { x: 0.1, y: 0.9, z: 0 },
    weight: 0.5,
    named,
    bearing: true,
    stance: (hip: IAutoMovieVector3): IWalkReachStance => ({
      end: { ankle: { x: hip.x, y: hip.y - 0.8, z: 0.2 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, toes: 0 },
      contact: { x: hip.x, y: 0, z: 0.2 },
      pitch: 0,
    }),
    pitch: undefined,
  };
}

function short(hip: IAutoMovieVector3, ankle: IAutoMovieVector3): number {
  return hip.y - ankle.y - 1;
}

test("claims the named shortening where the leg names one", () => {
  assert.equal(claim(short, side(-0.04), true, 0.1), -0.04);
  assert.equal(claim(short, side(-0.04), false, 0.1), -0.04);
});

test("claims only the margin for a leg not sharing the lowering", () => {
  assert.equal(claim(short, side(undefined), false, 0.1), -WALK_REACH_CLAIM);
});

test("claims the shortening from the joint to the stance under the lowered hip", () => {
  // The lowered hip is at 0.8 m; its stance puts the ankle at 0 m, 0.9 m
  // below the unlowered joint.
  assert.ok(Math.abs(claim(short, side(undefined), true, 0.1) - -0.1) <= 1e-12);
});
