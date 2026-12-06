import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { IHumanQuinticSegmentBoundary } from "./IHumanQuinticSegmentBoundary";
import type { IHumanQuinticSegmentState } from "./IHumanQuinticSegmentState";
import { humanQuinticSegmentPrepare } from "./humanQuinticSegmentPrepare";
import { prepareHumanQuinticSegmentState } from "./prepareHumanQuinticSegmentState";

// The boundary values come from t^5 and (1 + t)^2 at 0 s and 2 s.
const from: IHumanQuinticSegmentBoundary = {
  position: [0, 1],
  velocity: [0, 2],
  acceleration: [0, 2],
};
const to: IHumanQuinticSegmentBoundary = {
  position: [32, 9],
  velocity: [80, 6],
  acceleration: [160, 2],
};

test("scales endpoint derivatives into the normalized quintic", () => {
  assert.deepEqual(humanQuinticSegmentPrepare(from, to, 2), {
    end: 2,
    coefficients: [[0, 0, 0, 0, 0, 32], [1, 4, 4, 0, 0, 0]],
  });
});

function near(actual: number, expected: number, tolerance: number): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} against ${expected}`);
}

test("moves rest to rest on the minimum-jerk profile", () => {
  // Δ(10τ³ − 15τ⁴ + 6τ⁵) on τ = t/T, here Δ = 1 and T = 2 s: at the middle
  // ½, velocity 30·(1/16)/2 = 0.9375 and no acceleration; jerk 60/T³ at 0.
  const state: (t: number) => IHumanQuinticSegmentState = prepareHumanQuinticSegmentState(
    humanQuinticSegmentPrepare(
      { position: [0], velocity: [0], acceleration: [0] },
      { position: [1], velocity: [0], acceleration: [0] },
      2,
    ),
  );
  near(state(1).position[0]!, 0.5, 1e-12);
  near(state(1).velocity[0]!, 0.9375, 1e-12);
  near(state(1).acceleration[0]!, 0, 1e-12);
  near(state(0).jerk[0]!, 7.5, 1e-12);
});

test("takes each end's position, velocity and acceleration", () => {
  const start: IHumanQuinticSegmentBoundary = {
    position: [1, -2],
    velocity: [2, 0.5],
    acceleration: [3, -1],
  };
  const end: IHumanQuinticSegmentBoundary = {
    position: [4, 0],
    velocity: [-1, 0],
    acceleration: [0.5, 2],
  };
  const state: (t: number) => IHumanQuinticSegmentState = prepareHumanQuinticSegmentState(
    humanQuinticSegmentPrepare(start, end, 1.5),
  );
  for (const [at, boundary] of [
    [0, start],
    [1.5, end],
  ] as const)
    for (const c of [0, 1]) {
      near(state(at).position[c]!, boundary.position[c]!, 1e-9);
      near(state(at).velocity[c]!, boundary.velocity[c]!, 1e-9);
      near(state(at).acceleration[c]!, boundary.acceleration[c]!, 1e-9);
    }
});

test("neither overshoots nor outruns its peak rate between two knots at rest", () => {
  // The rate 30 τ² (1 − τ)² / T is never negative and peaks at 15/8 / T.
  const state: (t: number) => IHumanQuinticSegmentState = prepareHumanQuinticSegmentState(
    humanQuinticSegmentPrepare(
      { position: [0], velocity: [0], acceleration: [0] },
      { position: [1], velocity: [0], acceleration: [0] },
      1.3,
    ),
  );
  let last: number = 0;
  for (let i: number = 0; i <= 130; ++i) {
    const { position, velocity }: IHumanQuinticSegmentState = state(i / 100);
    assert.ok(position[0]! >= last - 1e-9 && position[0]! <= 1 + 1e-9, `position at ${i / 100}`);
    assert.ok(velocity[0]! >= -1e-9 && velocity[0]! <= 15 / 8 / 1.3 + 1e-9, `rate at ${i / 100}`);
    last = position[0]!;
  }
});
