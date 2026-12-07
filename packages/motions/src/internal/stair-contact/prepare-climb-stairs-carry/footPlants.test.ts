import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";


import { footPlants } from "./footPlants";

function window(
  part: IAutoMovieMotionHumanContactWindow["part"],
  kind: IAutoMovieMotionHumanContactWindow["kind"],
  start: number,
): IAutoMovieMotionHumanContactWindow {
  return { part, kind, start, end: start + 0.1, support: { kind: "ground" } };
}

test("keeps the part's plants in order of their start", () => {
  const late: IAutoMovieMotionHumanContactWindow = window("leftFoot", "plant", 0.6);
  const early: IAutoMovieMotionHumanContactWindow = window("leftFoot", "plant", 0.1);
  const contacts: readonly IAutoMovieMotionHumanContactWindow[] = [
    late,
    window("rightFoot", "plant", 0.3),
    window("leftFoot", "pivot", 0.2),
    early,
    window("leftHand", "plant", 0),
  ];
  const plants: IAutoMovieMotionHumanContactWindow[] = footPlants(contacts, "leftFoot");
  assert.equal(plants.length, 2);
  assert.equal(plants[0], early);
  assert.equal(plants[1], late);
  // The contacts given stay in their own order.
  assert.equal(contacts[0], late);
});

test("finds none for a part without plants", () => {
  assert.deepEqual(footPlants([window("leftFoot", "pivot", 0)], "leftFoot"), []);
});
