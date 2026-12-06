import { AutoMovieEngineGravity } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { meetFlight } from "./meetFlight";
import { tossFlight } from "./tossFlight";

test("meets an incoming throw when the gap closes", () => {
  assert.equal(meetFlight("pass", 6, 3), 2);
  assert.equal(meetFlight("pass", 1.25, 5), 0.25);
});

test("refuses throws that start in reach or move away", () => {
  for (const [ahead, closing, reason] of [
    [0, 3, "the throw starts within the reach"],
    [6, 0, "the throw never comes within reach"],
    [6, -3, "the throw never comes within reach"],
  ] as const)
    assert.throws(
      () => meetFlight("pass", ahead, closing),
      (error: unknown) =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "reach" &&
        error.axis === "partner" &&
        error.value === "pass" &&
        error.reason === reason,
    );
});

test("meets a self-toss on its descending pass", () => {
  const g: number = AutoMovieEngineGravity.STANDARD;
  // With one second of rise, a toss returns to launch height after two seconds.
  assert.equal(tossFlight("toss", g, 0), 2);
  // From half a gravity unit below the catch height, the toss meets it at its apex.
  assert.equal(tossFlight("toss", g, -g / 2), 1);
});

test("refuses a self-toss that falls or never reaches the catch height", () => {
  for (const [vy, fall] of [
    [0, 1],
    [1, -1],
  ] as const)
    assert.throws(
      () => tossFlight("toss", vy, fall),
      (error: unknown) =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "reach" &&
        error.axis === "partner" &&
        error.value === "toss",
    );
});
