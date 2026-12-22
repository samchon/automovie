import type { IAutoMovieCompilerLocation } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  actingBends, actingEvent, actingOrder,
} from "../../../../executable/cases/feature/actingCase";
import { AutoMovieMotionHumanFidget as Fidget } from "../../../../index";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

const session = motionSession.file();
const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/state/AutoMovieMotionHumanFidget.test.ts",
  line: 14,
  column: 46,
};

describe("AutoMovieMotionHumanFidget", () => {
  test("each habit comes after a wait within its range, and the whole lasts as long as it was given", () => {
    for (const body of ["m-average", "f-small"] as const) {
      const { clock, operations } = Fidget.over({
        length: 10, settle: 0.5, release: 0.5,
        habits: [
          { ...Fidget.STANDING.weightShift, name: "shift", after: { minimum: 0.5, maximum: 1.5 } },
          { ...Fidget.STANDING.lookAround, name: "look", after: { minimum: 0.5, maximum: 2 } },
        ],
      });
      assert.deepEqual(playHumanOperand({
        name: `fidget-${body}`, location, performers: [{ subject: "a", body }], phases: clock,
        declare: () => operations,
        promises: [
          actingOrder("carried", "shift", "shiftHeld", "shiftEnd", "look", "lookHeld", "lookEnd", "carriedEnd"),
          { type: "last", from: actingEvent("carried"), to: actingEvent("shift"), minimum: 0.5 - 1e-6, maximum: 1.5 + 1e-6 },
          { type: "last", from: actingEvent("shiftEnd"), to: actingEvent("look"), minimum: 0.5 - 1e-6, maximum: 2 + 1e-6 },
          { type: "last", from: actingEvent("start"), to: actingEvent("end"), minimum: 10 - 1e-6, maximum: 10 + 1e-6 },
          {
            type: "travel", point: { type: "joint", bone: "hips" }, along: { x: 1, y: 0, z: 0 },
            from: actingEvent("shift"), to: actingEvent("shiftHeld"), minimum: 0.03,
          },
          actingBends("head", "twist", "lookHeld", 18), actingBends("head", "twist", "lookEnd", 0),
        ],
      }, session), [], body);
    }
  });

  test("a habit whose hand goes several arm lengths ahead is refused at its target", () => {
    const { clock, operations } = Fidget.over({
      length: 6, settle: 0.5, release: 0.5,
      habits: [{
        name: "reach", after: { minimum: 0.5, maximum: 1 }, rise: 0.4, hold: 0.5, fall: 0.4,
        hands: [{
          side: "right",
          at: { from: { region: "sternum" }, out: 0, ahead: 6, fingers: { x: 0, y: 0, z: 1 }, palm: { x: 0, y: -1, z: 0 } },
        }],
      }],
    });
    assert.deepEqual(playHumanOperand({
      name: "fidget-past-the-arm", location, phases: clock, declare: () => operations,
      promises: [{ type: "refuse", axis: "target" }],
    }, session), []);
  });
});
