import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IAdmission } from "./IAdmission";
import { admit } from "./admit";

const DOCK: IAdmission["from"] = { prop: "dock", surface: "deck" };
const BOAT: IAdmission["to"] = { prop: "boat", surface: "deck" };

/** The refused axis, or undefined when admitted. */
function refused(params: IAdmission): string | undefined {
  try {
    admit(params);
    return undefined;
  } catch (error: unknown) {
    assert.ok(error instanceof AutoMovieMotionHumanRefusal);
    assert.equal(error.kind, "base");
    return error.axis;
  }
}

test("admits a two-step interval of 1.2 to 3 s inclusive between distinct props", () => {
  assert.equal(refused({ from: DOCK, to: BOAT, duration: 1.2 }), undefined);
  assert.equal(refused({ from: DOCK, to: BOAT, duration: 3, docking: "co-moving" }), undefined);
  assert.equal(refused({ from: DOCK, to: BOAT, duration: 2, docking: "stationary" }), undefined);
});

test("refuses a duration just outside the interval", () => {
  assert.equal(refused({ from: DOCK, to: BOAT, duration: 1.199 }), "seconds");
  assert.equal(refused({ from: DOCK, to: BOAT, duration: 3.001 }), "seconds");
});

test("refuses two surfaces of one prop, after the duration", () => {
  assert.equal(refused({ from: DOCK, to: { ...DOCK, surface: "stern" }, duration: 2 }), "to");
  // The duration is checked first.
  assert.equal(refused({ from: DOCK, to: { ...DOCK, surface: "stern" }, duration: 9 }), "seconds");
});
