import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { boneIndex } from "./boneIndex";

test("reads each humanoid bone's index from the engine's bone order", () => {
  for (const [bone, index] of Object.entries(AutoMovieEngineBoneIndex))
    assert.equal(boneIndex(bone), index, bone);
  assert.equal(boneIndex("hips"), 0);
});
