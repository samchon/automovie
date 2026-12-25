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

test("the parts of a sole come down and leave one after the other, and a foot that stays keeps both", (): void => {
  const steps = [{ side: "left", z: 0.5 }, { side: "right", z: 1 }, { side: "left", z: 1 }] as const;
  const on = [{ part: "Heel", bears: "first" }, { part: "ToePads", bears: "last" }] as const;
  const { beats, contacts, balanced } = AutoMovieMotionWalk.parts({ steps, by: "leg", seconds: 0.6, body: "a", stood: STAGE_START, on, still: 0, settles: 0.5 });
  assert.deepEqual(beats.map(({ name }) => name), ["off1", "mid1", "land1", "off2", "mid2", "land2", "off3", "mid3", "land3", "settled"]);
  assert.deepEqual(balanced.map(({ from, to }) => [from, to]), [["begin", "off1"], ["settled", null]]);
  assert.deepEqual(contacts(null).map(({ from, to, sets }) => [from, to, sets]), [
    ["begin", "off1", null], ["begin", "off1", null], ["begin", "land1", null], ["begin", "off2", null],
    ["land1", "land2", null], ["off2", "off3", "land1"], ["land2", null, null], ["off3", null, "land2"], ["land3", null, null], ["settled", null, "land3"],
  ]);
});

test("a part of a sole that bears while the person stands is up on the way", (): void => {
  const steps = [{ side: "left", z: 0.5 }, { side: "right", z: 0.5 }] as const;
  const { contacts } = AutoMovieMotionWalk.parts({ steps, by: "leg", seconds: 0.6, body: "a", stood: STAGE_START, on: [{ part: "Heel", bears: "still" }] });
  assert.deepEqual(contacts(null).map(({ from, to }) => [from, to]), [["begin", "off1"], ["begin", "off1"], ["land2", null], ["land2", null]]);
});

test("the last landing is told with the stated share, on a floor and on marks", (): void => {
  const sum = Object.values(secondsOf(0.4)).reduce((all: number, one) => all + (one as number), 0);
  assert.ok(Math.abs(AutoMovieMotionWalk.lasts({ ...walk, shared: 0.4 }) - sum) <= 1e-9);
  const to = onPart("tread", "top");
  const marks: readonly AutoMovieMotionWalk.IMark[] = [{ side: "left", to }, { side: "right", to }];
  const told = AutoMovieMotionWalk.marksLast({ marks, seconds: 0.6, shared: 0.4 });
  assert.ok(Math.abs(told - (0.35 + 0.36 + 0.24 + 0.36)) <= 1e-9);
});
