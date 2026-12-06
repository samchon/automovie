import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMoviePhysicalProfile, IAutoMoviePhysicalSegment } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { places } from "./places";

/** A massless segment on a bone, unplaced. */
function segment(bone: string): IAutoMoviePhysicalSegment {
  return {
    bone,
    neutral: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    mass: 0,
    centerOfMass: { x: 0, y: 0, z: 0 },
    inertia: { x: 0, y: 0, z: 0 },
    inertiaRotation: { x: 0, y: 0, z: 0, w: 1 },
    shapes: [],
  };
}

describe("places", () => {
  test("indexes each segment's place by its bone and leaves other bones empty", () => {
    const profile: IAutoMoviePhysicalProfile = {
      id: "p",
      mass: 0,
      centerOfMass: { x: 0, y: 0, z: 0 },
      segments: [segment("spine"), segment("hips"), segment("leftHand")],
      joints: [],
      materials: [],
      provenance: "test",
    };
    const read: readonly (number | undefined)[] = places(profile);
    assert.equal(read[AutoMovieEngineBoneIndex.spine], 0);
    assert.equal(read[AutoMovieEngineBoneIndex.hips], 1);
    assert.equal(read[AutoMovieEngineBoneIndex.leftHand], 2);
    assert.equal(read[AutoMovieEngineBoneIndex.head], undefined);
  });
});
