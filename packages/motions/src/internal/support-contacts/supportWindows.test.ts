import type { IAutoMovieMotionHumanContactWindow, IAutoMovieMotionHumanSupport } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ISupportContactPlaced } from "./ISupportContactPlaced";
import { supportWindows } from "./supportWindows";

/** Two binary64 rounding units for dividing integral seconds into shares. */
const ROUNDING: number = 2 * Number.EPSILON;

test("keeps exactly the placements neighbouring keys share, at the keys' shares of the span", () => {
  const heel: ISupportContactPlaced = { identity: 0, placed: 0, limb: 0, part: "leftFoot", kind: "bear", target: "on" };
  const firstGrip: ISupportContactPlaced = {
    identity: 1,
    placed: 2,
    limb: 1,
    part: "rightHand",
    kind: "grip",
    target: { kind: "prop", subject: "rail", point: "end" },
  };
  // The same target, placed anew.
  const secondGrip: ISupportContactPlaced = { ...firstGrip, identity: 2, placed: 3 };
  const opening: IAutoMovieMotionHumanSupport.IContact[] = [];
  const windows: IAutoMovieMotionHumanContactWindow[] = supportWindows(
    { subject: "lead", params: { stances: [], on: { kind: "prop", subject: "step", point: "top" } } },
    [
      { time: 0, contacts: [heel] },
      { time: 1, contacts: [heel] },
      { time: 2, contacts: [firstGrip] },
      { time: 3, contacts: [secondGrip] },
      { time: 4, contacts: [heel, secondGrip] },
    ],
    4,
    (_window: IAutoMovieMotionHumanContactWindow, contact: IAutoMovieMotionHumanSupport.IContact): void => {
      opening.push(contact);
    },
    (contact: IAutoMovieMotionHumanSupport.IContact): "heel" | undefined => (contact === heel ? "heel" : undefined),
  );
  // Each window is told with the exact authored contact that opened it.
  assert.equal(windows.length, 4);
  assert.ok(opening[0] === heel && opening[1] === firstGrip && opening[2] === secondGrip && opening[3] === heel);
  const [oldFoot, oldHand, newHand, newFoot] = windows as [
    IAutoMovieMotionHumanContactWindow,
    IAutoMovieMotionHumanContactWindow,
    IAutoMovieMotionHumanContactWindow,
    IAutoMovieMotionHumanContactWindow,
  ];
  const span = (window: IAutoMovieMotionHumanContactWindow, start: number, end: number): void =>
    assert.ok(nclose(window.start, start, ROUNDING) && nclose(window.end, end, ROUNDING), `${window.start}..${window.end}`);
  // The heel ends at the last key it is down; reappearing opens a new window.
  assert.equal(oldFoot.kind, "plant");
  assert.equal(oldFoot.socket, "heel");
  assert.deepEqual(oldFoot.support.kind === "prop" ? [oldFoot.support.subject, oldFoot.support.point] : [], ["step", "top"]);
  span(oldFoot, 0, 0.25);
  span(newFoot, 1, 1);
  // A replaced grip splits even on the same target, the new one opening at its own key.
  assert.equal(oldHand.kind, "grip");
  assert.deepEqual(oldHand.support.kind === "prop" ? [oldHand.support.subject, oldHand.support.point] : [], ["rail", "end"]);
  span(oldHand, 0.5, 0.5);
  span(newHand, 0.75, 1);
});
