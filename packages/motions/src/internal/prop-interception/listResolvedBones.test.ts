import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieResolvedBone, IAutoMovieResolvedBones } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { listResolvedBones } from "./listResolvedBones";

/** A resolved bone at the origin, unturned. */
function resolved(bone: IAutoMovieResolvedBone["bone"]): IAutoMovieResolvedBone {
  return {
    bone,
    localRotation: { x: 0, y: 0, z: 0, w: 1 },
    worldPosition: { x: 0, y: 0, z: 0 },
    worldRotation: { x: 0, y: 0, z: 0, w: 1 },
  };
}

describe("listResolvedBones", () => {
  test("puts each bone at its own index and leaves the rest empty", () => {
    const hand: IAutoMovieResolvedBone = resolved("leftHand");
    const hips: IAutoMovieResolvedBone = resolved("hips");
    const list: IAutoMovieResolvedBones = listResolvedBones([hand, hips]);
    assert.equal(list[AutoMovieEngineBoneIndex.leftHand], hand);
    assert.equal(list[AutoMovieEngineBoneIndex.hips], hips);
    assert.equal(list.length, AutoMovieEngineBoneIndex.leftHand + 1);
    assert.equal(
      list.filter((bone: IAutoMovieResolvedBone | undefined): boolean => bone !== undefined).length,
      2,
    );
  });
});
