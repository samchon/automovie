import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { AutoMovieMotionWalk } from "../../../templates/locomotion/walking/AutoMovieMotionWalk";
import { LEVEL } from "../../statement/LEVEL";
import { STAGE_START } from "./STAGE_START";
import { placeStrider } from "./placeStrider";

/** Two full strides between a departure and a closing step on the 0.42 m links of placeStrider. */
export function keyedWalk(swingSeconds: number, origin: number) {
  const place = (z: number, y = 0): IAutoMovieRigidTransform => ({
    position: { x: 0, y, z }, rotation: LEVEL,
  });
  // With the thigh and shin inclined equally either side of vertical,
  // the ankle comes straight up. Counter-rotate each foot to keep it level.
  const pose = (left: number, right: number, leftKnee = 0, rightKnee = 0) => [
    { of: "leftUpperLeg", axis: "flexion", value: left },
    { of: "leftLowerLeg", axis: "flexion", value: leftKnee },
    { of: "leftFoot", axis: "flexion", value: leftKnee - left },
    { of: "rightUpperLeg", axis: "flexion", value: right },
    { of: "rightLowerLeg", axis: "flexion", value: rightKnee },
    { of: "rightFoot", axis: "flexion", value: rightKnee - right },
  ] as const;
  const standing = pose(0, 0);
  const leftAhead = pose(15, -15);
  const rightAhead = pose(-15, 15);
  const left: AutoMovieMotionWalk.IKeyed.ISwing = {
    off: { seconds: 0.125, values: rightAhead },
    mid: { seconds: swingSeconds / 2, values: pose(30, 0, 60) },
    land: { seconds: swingSeconds / 2, values: leftAhead },
  };
  const right: AutoMovieMotionWalk.IKeyed.ISwing = {
    off: { seconds: 0.125, values: leftAhead },
    mid: { seconds: swingSeconds / 2, values: pose(0, 30, 0, 60) },
    land: { seconds: swingSeconds / 2, values: rightAhead },
  };
  // Half of the 30-degree split between the legs is 15 degrees.
  const half = 0.84 * (Math.sqrt(6) - Math.sqrt(2)) / 4;
  const drop = 0.84 * ((Math.sqrt(6) + Math.sqrt(2)) / 4 - 1);
  const split = (n: number) => place(n * half, drop);
  const step = (swing: AutoMovieMotionWalk.IKeyed.ISwing, n: number) => ({
    swing, off: split(n - 1), mid: place(n * half), land: split(n + 1),
  });
  const end = place(10 * half);
  const act = AutoMovieMotionWalk.keyed({
    id: "walk", from: STAGE_START, body: "walker", standing,
    steps: [
      { swing: { ...left, off: { seconds: 0.25, values: standing } }, off: place(0), mid: place(0), land: split(1) },
      step(right, 2), step(left, 4), step(right, 6), step(left, 8),
      { swing: { ...right, land: { ...right.land, values: standing } }, off: split(9), mid: end, land: end },
    ],
    settle: { seconds: 0.25, place: end },
  });
  return {
    bodies: [{
      ...placeStrider("walker"), fixed: true,
      start: { in: { type: "world" as const }, place: place(origin, 0.9) },
    }],
    statements: [act],
  };
}
