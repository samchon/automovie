import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { limbOf } from "./limbOf";

describe("step/limbOf", () => {
  const holds = { left: "mug", right: "key" };

  test("maps arm, leg, and held effectors to their carrying limb", () => {
    assert.equal(limbOf({ type: "hand", side: "left" }, holds), "leftArm");
    assert.equal(limbOf({ type: "elbow", side: "right" }, holds), "rightArm");
    assert.equal(limbOf({ type: "forearm", side: "left" }, holds), "leftArm");
    assert.equal(limbOf({ type: "foot", side: "right" }, holds), "rightLeg");
    assert.equal(limbOf({ type: "knee", side: "left" }, holds), "leftLeg");
    assert.equal(limbOf({ type: "shin", side: "right" }, holds), "rightLeg");
    assert.equal(limbOf({ type: "held", prop: "mug", surface: "grip" }, holds), "leftArm");
    assert.equal(limbOf({ type: "held", prop: "key", surface: "grip" }, holds), "rightArm");
  });

  test("refuses unheld props and trunk/head/worn effectors on the goals axis", () => {
    for (const effector of [
      { type: "held", prop: "unheld", surface: "grip" } as const,
      { type: "head" } as const,
      { type: "pelvis" } as const,
      { type: "chest" } as const,
      { type: "back" } as const,
      { type: "worn", prop: "hat" } as const,
    ]) {
      assert.throws(
        () => limbOf(effector, holds),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter" &&
          error.axis === "goals" &&
          error.value === effector.type,
      );
    }
  });
});
