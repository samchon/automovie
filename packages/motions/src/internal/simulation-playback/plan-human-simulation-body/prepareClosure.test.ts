import type { IAutoMoviePhysicalProfile } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareClosure } from "./prepareClosure";

/** A spine and two arms on the hips, declared out of code-unit order. */
const profile: IAutoMoviePhysicalProfile = {
  segments: ["hips", "spine", "chest", "leftUpperArm", "leftLowerArm", "rightUpperArm"].map(
    (bone: string) => ({ bone, shapes: [] }),
  ),
  joints: [
    ["hips", "spine"],
    ["spine", "chest"],
    ["chest", "leftUpperArm"],
    ["leftUpperArm", "leftLowerArm"],
    ["chest", "rightUpperArm"],
  ].map(([parent, child]) => ({ parent, child })),
} as unknown as IAutoMoviePhysicalProfile;

describe("prepareClosure", () => {
  const closure = prepareClosure(profile);

  test("returns a segment and every segment below it in code-unit order", () => {
    assert.deepEqual(closure([3]), ["leftLowerArm", "leftUpperArm"]);
    assert.deepEqual(closure([2]), ["chest", "leftLowerArm", "leftUpperArm", "rightUpperArm"]);
    assert.deepEqual(closure([4]), ["leftLowerArm"]);
  });

  test("joins the subtrees of several segments once each", () => {
    assert.deepEqual(closure([5, 3]), ["leftLowerArm", "leftUpperArm", "rightUpperArm"]);
    assert.deepEqual(closure([2, 3]), closure([2]));
  });

  test("excepts the root", () => {
    assert.deepEqual(closure([0]), []);
    assert.deepEqual(closure([1]), [
      "chest",
      "leftLowerArm",
      "leftUpperArm",
      "rightUpperArm",
      "spine",
    ]);
    assert.deepEqual(closure([]), []);
  });
});
