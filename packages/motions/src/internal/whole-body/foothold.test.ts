import type { IAutoMovieStagingBody, IAutoMovieStagingCondition, IAutoMovieStagingMeasure } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieMotionBody } from "../../templates/IAutoMovieMotionBody";
import { AHEAD } from "../statement/AHEAD";
import { UP } from "../statement/UP";
import { facing } from "../statement/facing";
import { held } from "../statement/held";
import { onPart } from "../statement/onPart";
import { STAGE_START } from "../test/staging/STAGE_START";
import { placeBox } from "../test/staging/placeBox";
import { placeWalker } from "../test/staging/placeWalker";
import { playActs } from "../test/staging/playActs";
import { useStageCompiler } from "../test/staging/useStageCompiler";
import { foothold } from "./foothold";

useStageCompiler();

const [LEFT, GOES] = [{ x: 1, y: 0, z: 0 }, { x: 0.05, y: 0.02, z: 0.16 }] as const;

/** At the begin a measure has a value. */
function is(id: string, measure: IAutoMovieStagingMeasure, value: number): IAutoMovieStagingCondition {
  return { type: "condition", id, when: { type: "moment", at: STAGE_START }, that: { type: "within", measure, within: { least: value, most: value } }, required: true };
}

/** A foot that goes to the left, up and ahead comes there in the axes of its body and leans as it did. */
function goes(placed: IAutoMovieStagingBody, body: IAutoMovieMotionBody): void {
  const { a, b } = foothold({ body, stood: STAGE_START, part: "leftSole", goes: GOES, span: { from: "begin", to: null, sets: null } });
  const stood = facing(held(b, STAGE_START));
  // A distance is counted in the axes of the frame it starts from. Both bodies stand along the axes of the world.
  const way = (along: typeof UP): IAutoMovieStagingMeasure => ({ type: "distance", from: { type: "aligned", place: stood, attitude: { type: "world" } }, to: a, along });
  playActs({
    seconds: 0.1, gravity: 0, bodies: [placed],
    statements: [
      is("to the left", way(LEFT), GOES.x), is("up", way(UP), GOES.y), is("ahead", way(AHEAD), GOES.z),
      ...[UP, AHEAD].map((axis, index) => is(`attitude ${index}`, { type: "angle", a: stood, axisA: axis, b: a, axisB: axis }, 0)),
    ],
  });
}

test("a sole that bears as a whole lies flat, and a heel that comes up leaves the toes down", (): void => {
  const zero = { type: "held", value: 0 } as const;
  const holdOf = (part: string) => foothold({ body: "a", stood: STAGE_START, part, span: { from: "begin", to: null, sets: null } }).hold;
  const sole = holdOf("leftSole");
  for (const axis of ["x", "y", "z", "turnX", "turnZ"] as const) assert.deepEqual(sole?.[axis], zero, axis);
  // Each end keeps its place, so both together leave no tilt either.
  for (const part of ["leftHeel", "leftToePads"]) for (const axis of ["x", "y", "z"] as const) assert.deepEqual(holdOf(part)?.[axis], zero, `${part} ${axis}`);
  assert.deepEqual(holdOf("leftHeel")?.turnX, { type: "open" });
  assert.equal(holdOf("leftToePads")?.turnX?.type, "bounded");
});

describe("A foothold is counted in the axes of the body", (): void => {
  // The shank leans by acos(0.52 / 0.6), which is 29.9 degrees. Along its own axes 0.16 m ahead would be 0.08 m into the ground.
  test("the foot of a leaning shank goes level", (): void => {
    goes(placeWalker({ id: "walker", legs: 2, height: 0.52, speed: 0 }), { id: "walker", names: { leftSole: "foot0", rightSole: "foot1" } });
  });

  test("a foot that stands upright goes as far", (): void => {
    goes(placeBox({ id: "box", half: { x: 0.05, y: 0.05, z: 0.1 }, mass: 1, at: { x: 0, y: 0.05, z: 0 } }), { id: "box", names: { leftSole: "bottom" } });
  });

  test("a foot that goes nowhere stays where it stood", (): void => {
    const body: IAutoMovieMotionBody = { id: "box", names: { leftSole: "bottom" } };
    const { a, b } = foothold({ body, stood: STAGE_START, part: "leftSole", span: { from: "begin", to: null, sets: null } });
    playActs({
      seconds: 0.1, gravity: 0, bodies: [placeBox({ id: "box", half: { x: 0.05, y: 0.05, z: 0.1 }, mass: 1, at: { x: 0, y: 0.05, z: 0 } })],
      statements: [
        is("place", { type: "distance", from: onPart("box", "bottom"), to: a }, 0),
        is("attitude", { type: "angle", a: facing(b), axisA: AHEAD, b: a, axisB: AHEAD }, 0),
      ],
    });
  });
});
