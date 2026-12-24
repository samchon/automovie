import assert from "node:assert/strict";
import { test } from "vitest";

import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionWalk } from "./AutoMovieMotionWalk";

const walk = { by: "leg", seconds: 0.6, steps: AutoMovieMotionWalk.along({ points: [{ z: 2 }], step: 0.7 }) } as const;

/** Seconds from one beat to the next, by the name of the later one. */
const secondsOf = (shared?: number): Readonly<Record<string, unknown>> =>
  Object.fromEntries(
    AutoMovieMotionWalk.parts({ ...walk, body: "a", stood: STAGE_START, ...(shared === undefined ? {} : { shared }) }).beats.map(
      ({ name, arrives }) => [name, arrives],
    ),
  );

test("both feet bear for the stated share of a step, and for 0.22 of it where none is stated", (): void => {
  assert.deepEqual(secondsOf(), secondsOf(0.22));
  const { off2, mid2, land2 } = secondsOf(0.4);
  assert.ok(Math.abs((off2 as number) - 0.24) <= 1e-12);
  assert.ok(Math.abs((mid2 as number) - 0.18) <= 1e-12 && mid2 === land2);
});

test("the last landing is told with the stated share, on a floor and on marks", (): void => {
  const sum = Object.values(secondsOf(0.4)).reduce((all: number, one) => all + (one as number), 0);
  assert.ok(Math.abs(AutoMovieMotionWalk.lasts({ ...walk, shared: 0.4 }) - sum) <= 1e-9);
  const to = onPart("tread", "top");
  const marks: readonly AutoMovieMotionWalk.IMark[] = [{ side: "left", to }, { side: "right", to }];
  const told = AutoMovieMotionWalk.marksLast({ marks, seconds: 0.6, shared: 0.4 });
  assert.ok(Math.abs(told - (0.35 + 0.36 + 0.24 + 0.36)) <= 1e-9);
});
