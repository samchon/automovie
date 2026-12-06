import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareWalkHeadingLeaned } from "./prepareWalkHeadingLeaned";

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${actual} against ${expected}`);
}

const ANKLE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

test("keeps a heading within the lean band about the line to the hip", () => {
  // The hip 1 m ahead (+Z, heading 0) and a 0.5 m leeway: the band is
  // asin(0.5) = 30°, so 20° stays and 50° is cut back to 30°.
  const leaned: ReturnType<typeof prepareWalkHeadingLeaned> = prepareWalkHeadingLeaned(0.5);
  const hip: IAutoMovieVector3 = { x: 0, y: 0.9, z: 1 };
  near(leaned(20, ANKLE, hip, false), 20);
  near(leaned(50, ANKLE, hip, false), 30);
  near(leaned(-80, ANKLE, hip, false), -30);
});

test("keeps any heading when the hip lies within the leeway", () => {
  const leaned: ReturnType<typeof prepareWalkHeadingLeaned> = prepareWalkHeadingLeaned(0.5);
  assert.equal(leaned(120, ANKLE, { x: 0.2, y: 0.9, z: 0.3 }, false), 120);
});

test("reads a backward step against the line behind the foot", () => {
  // The hip 1 m behind (heading 180 from the ankle): facing forward (0°) is
  // 180° off the line, but a backward step leans the leg the other way, so
  // 0° lies on the reversed line and 40° is cut to 30°.
  const leaned: ReturnType<typeof prepareWalkHeadingLeaned> = prepareWalkHeadingLeaned(0.5);
  const hip: IAutoMovieVector3 = { x: 0, y: 0.9, z: -1 };
  near(leaned(0, ANKLE, hip, true), 0);
  near(leaned(40, ANKLE, hip, true), 30);
  // Forward, the same foot is turned onto the band's nearer edge.
  near(Math.abs(leaned(0, ANKLE, hip, false)), 150);
});
