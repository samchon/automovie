import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import { hangFrictionBone } from "./hangFrictionBone";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

test("bears a foot through its toes, a knee through its shin and a hand through itself", () => {
  for (const side of ["left", "right"] as const) {
    assert.equal(hangFrictionBone({ type: "foot", side }), AutoMovieEngineBoneIndex[`${side}Toes`]);
    assert.equal(hangFrictionBone({ type: "knee", side }), AutoMovieEngineBoneIndex[`${side}LowerLeg`]);
    assert.equal(hangFrictionBone({ type: "hand", side }), AutoMovieEngineBoneIndex[`${side}Hand`]);
  }
});

test("gives the pelvis no leaning bone", () => {
  assert.equal(hangFrictionBone({ type: "pelvis" }), undefined);
});
