import { AutoMovieEngineGravity, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { ropeSwingTrajectory } from "./ropeSwingTrajectory";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

const ANCHOR: IAutoMovieVector3 = { x: 1, y: 5, z: -2 };
const DIRECTION: IAutoMovieVector3 = { x: 0.6, y: 0, z: 0.8 };
// 3 m below and 0.5 m back from the anchor, in the swing's vertical plane.
const START: IAutoMovieVector3 = { x: 1 - 0.3, y: 2, z: -2 - 0.4 };

function close(a: IAutoMovieVector3, b: IAutoMovieVector3, e: number = 1e-12): void {
  for (const k of ["x", "y", "z"] as const) assert.ok(Math.abs(a[k] - b[k]) < e, `${k}: ${a[k]} vs ${b[k]}`);
}

test("starts at rest at the start point", () => {
  const swing = ropeSwingTrajectory(ANCHOR, DIRECTION, START);
  close(swing.at(0), START);
  close(swing.velocity(0), { x: 0, y: 0, z: 0 });
});

test("takes half the small-angle period, π√(r/g), to reach the mirror point", () => {
  const swing = ropeSwingTrajectory(ANCHOR, DIRECTION, START);
  const radius: number = Math.hypot(0.5, 3);
  assert.ok(Math.abs(swing.half - Math.PI * Math.sqrt(radius / AutoMovieEngineGravity.STANDARD)) < 1e-12);
  close(swing.at(swing.half), { x: 1 + 0.3, y: 2, z: -2 + 0.4 });
});

test("keeps the rope's length and passes below the anchor at the quarter period", () => {
  const swing = ropeSwingTrajectory(ANCHOR, DIRECTION, START);
  const radius: number = Math.hypot(0.5, 3);
  for (const t of [0.1, 0.4, 0.9, swing.half * 0.7])
    assert.ok(Math.abs(AutoMovieEngineVector3.distance(swing.at(t), ANCHOR) - radius) < 1e-12);
  close(swing.at(swing.half / 2), { x: 1, y: 5 - radius, z: -2 });
});

test("reports the derivative of its position", () => {
  const swing = ropeSwingTrajectory(ANCHOR, DIRECTION, START);
  const h: number = 1e-6;
  for (const t of [0.2, 0.55, 1.1]) {
    const slope: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(swing.at(t + h), swing.at(t - h)),
      1 / (2 * h),
    );
    close(swing.velocity(t), slope, 1e-6);
  }
});
