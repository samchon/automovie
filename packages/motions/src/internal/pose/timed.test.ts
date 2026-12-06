import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { motionClock } from "../phase-clock/motionClock";
import { readAuthoredHumanPhases } from "../phase-clock/readAuthoredHumanPhases";
import { timed } from "./timed";

test("places named pose keys at their authored seconds", () => {
  assert.deepEqual(
    timed(phases(), [{ time: "start" }, { time: "touch" }, { time: "end" }]),
    [0, 1.25, 4],
  );
});

test("refuses a single key before reading its instant", () => {
  assert.throws(
    () => timed(phases(), [{ time: "absent" }]),
    (error: unknown): boolean => {
      assert.ok(error instanceof AutoMovieMotionHumanRefusal);
      assert.equal(error.axis, "keys");
      assert.equal(error.value, 1);
      assert.deepEqual(error.feasible, {
        kind: "range",
        minimum: 2,
        maximum: null,
        unit: "",
      });
      return true;
    },
  );
});

test("refuses equal and reversed key seconds with a strict lower bound", () => {
  for (const instant of ["touch", "start"])
    assert.throws(
      () => timed(phases(), [{ time: "touch" }, { time: instant }]),
      (error: unknown): boolean => {
        assert.ok(error instanceof AutoMovieMotionHumanRefusal);
        assert.equal(error.axis, "keys[1].time");
        assert.equal(error.value, instant);
        assert.deepEqual(error.feasible, {
          kind: "range",
          minimum: 1.25,
          maximum: null,
          unit: "s",
          open: "minimum",
        });
        return true;
      },
    );
});

function phases(): IAutoMovieMotionHumanPhases<string> {
  return readAuthoredHumanPhases(motionClock(4, [{ name: "touch", time: 1.25 }]), {
    aliases: [],
    silent: [],
    uses: [],
  });
}
