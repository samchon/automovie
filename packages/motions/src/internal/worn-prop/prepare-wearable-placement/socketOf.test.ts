import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { testAffordance } from "../../../../../../tooling/test-runner/src/support/motions/testAffordance";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { ORIGIN } from "../../reference-frames/ORIGIN";
import { ZERO } from "../../reference-frames/ZERO";
import { socketOf } from "./socketOf";

const WEAR: IAutoMovieAffordance = testAffordance("wear", "socket", { x: 0.01, y: 0.02, z: -0.01 });
const HOLD: IAutoMovieAffordance = testAffordance("hold", "handle", ZERO);
const HAT: IAutoMovieMotionHumanProp = { subject: "hat", frame: ORIGIN, points: {} };

function refused(prop: IAutoMovieMotionHumanProp, values: readonly string[]): void {
  assert.throws(
    (): unknown => socketOf(prop),
    (error: unknown): boolean => {
      if (
        !(error instanceof AutoMovieMotionHumanRefusal) ||
        error.kind !== "affordance" ||
        error.axis !== "prop" ||
        error.value !== "hat"
      )
        return false;
      assert.deepStrictEqual(error.feasible, { kind: "alternatives", values });
      return true;
    },
  );
}

describe("socketOf", () => {
  test("reads the wear socket among the wearable's contacts", () => {
    assert.equal(socketOf({ ...HAT, affordances: [HOLD, WEAR] }), WEAR);
  });

  test("refuses a wearable without one, naming the contacts it declares", () => {
    refused({ ...HAT, affordances: [HOLD] }, ["hold"]);
    refused(HAT, []);
  });
});
