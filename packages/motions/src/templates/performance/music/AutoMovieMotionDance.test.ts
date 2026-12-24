import assert from "node:assert/strict";
import { test } from "vitest";

import { STAGE_LOCATION as location } from "../../../internal/test/staging/STAGE_LOCATION";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionDance } from "./AutoMovieMotionDance";

/** Seconds for which the foot waits on the floor before its second step, a second after the first one. */
const waits = (air?: AutoMovieMotionDance.ISteps["air"]): number => {
  const { statements } = AutoMovieMotionDance.steps({
    id: "dances", location, from: STAGE_START, body: "a", by: "leg", ...(air === undefined ? {} : { air }),
    steps: [{ name: "one", at: 1, side: "left", foot: { x: 0.2 } }, { name: "two", at: 2, side: "right", foot: { x: 0.2 } }],
  });
  const off = statements.find(({ id }) => id === "off two");
  assert.ok(off?.type === "instant" && off.bounds !== undefined);
  const [{ prefers } = {}] = off.bounds;
  assert.ok(typeof prefers === "number");
  return prefers;
};

test("a foot is in the air for the stated share of a beat, up to the stated seconds", (): void => {
  const near = (value: number, wanted: number): void => assert.ok(Math.abs(value - wanted) <= 1e-9, `${value} is not ${wanted}`);
  near(waits(), 0.65);
  near(waits({ share: 0.2 }), 0.8);
  near(waits({ share: 0.85, most: 1 }), 0.15);
});
