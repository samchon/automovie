import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { IHumanWalkPrint } from "../../walk-footprints/IHumanWalkPrint";
import type { IHumanWalkStep } from "../../walk-footprints/IHumanWalkStep";
import { stepsBackward } from "./stepsBackward";

const FROM: IHumanWalkPrint = { side: "left", ankle: { x: 0, y: 0, z: 0 }, yaw: 0 };

function step(ankle: IAutoMovieVector3, heading: number): IHumanWalkStep {
  return {
    side: "left",
    ankle,
    yaw: heading,
    lifts: 0,
    lands: 0.5,
    middle: ankle,
    heading,
  };
}

/** A step of `length` metres `bearing` degrees from the pelvis's heading. */
function toward(bearing: number, heading: number, length: number = 0.5): IHumanWalkStep {
  const r: number = ((heading + bearing) * Math.PI) / 180;
  return step({ x: length * Math.sin(r), y: 0, z: length * Math.cos(r) }, heading);
}

test("reads a step behind the pelvis's heading as backward travel", () => {
  assert.equal(stepsBackward(FROM, toward(180, 0)), true);
  assert.equal(stepsBackward(FROM, toward(180, 75)), true);
  assert.equal(stepsBackward(FROM, toward(0, 0)), false);
  assert.equal(stepsBackward(FROM, toward(90, 30)), false);
});

test("bounds backward travel by a 120° sector behind the heading", () => {
  // Inside the sector the step's cosine to the heading falls below -1/2.
  assert.equal(stepsBackward(FROM, toward(125, 0)), true);
  assert.equal(stepsBackward(FROM, toward(-125, 40)), true);
  assert.equal(stepsBackward(FROM, toward(115, 0)), false);
  assert.equal(stepsBackward(FROM, toward(-115, 40)), false);
});

test("reads a step in place as no travel", () => {
  assert.equal(stepsBackward(FROM, step({ x: 0, y: 0, z: 0 }, 0)), false);
});
