import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sameFrame } from "./sameFrame";

describe("sameFrame", (): void => {
  const ground: IAutoMovieMotionHumanContactWindow.ISupport = { kind: "ground" };
  const raised: IAutoMovieMotionHumanContactWindow.ISupport = {
    kind: "ground",
    height: 0.4,
  };
  const chair: IAutoMovieMotionHumanContactWindow.ISupport = {
    kind: "prop",
    subject: "chair",
  };
  const seat: IAutoMovieMotionHumanContactWindow.ISupport = {
    kind: "prop",
    subject: "chair",
    point: "seat",
  };
  const back: IAutoMovieMotionHumanContactWindow.ISupport = {
    kind: "prop",
    subject: "chair",
    point: "back",
  };
  const shoulder: IAutoMovieMotionHumanContactWindow.ISupport = {
    kind: "person",
    subject: "b",
    type: "bone",
    bone: "leftShoulder",
  };
  const upperArm: IAutoMovieMotionHumanContactWindow.ISupport = {
    kind: "person",
    subject: "b",
    type: "bone",
    bone: "leftUpperArm",
  };

  test("holds every ground as one frame, whatever its height", (): void => {
    assert.equal(sameFrame(ground, raised), true);
    assert.equal(sameFrame(ground, chair), false);
  });

  test("holds a prop's frame across points only when either leaves its point open", (): void => {
    assert.equal(sameFrame(chair, seat), true);
    assert.equal(sameFrame(seat, chair), true);
    assert.equal(sameFrame(seat, back), false);
    assert.equal(sameFrame(seat, { ...seat, subject: "bench" }), false);
    assert.equal(sameFrame(seat, ground), false);
  });

  test("holds a person's frame only on the same subject and segment", (): void => {
    assert.equal(sameFrame(shoulder, { ...shoulder }), true);
    assert.equal(sameFrame(shoulder, upperArm), false);
    assert.equal(sameFrame(shoulder, { ...shoulder, subject: "c" }), false);
    assert.equal(sameFrame(shoulder, chair), false);
  });
});
