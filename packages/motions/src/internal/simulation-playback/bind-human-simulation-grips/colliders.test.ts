import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMoviePhysicalShape, IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { colliders } from "./colliders";
import type { IGripping } from "./IGripping";

/** A sphere collider named for the bone it came from. */
function sphere(id: string): IAutoMoviePhysicalShape {
  return {
    id,
    material: "skin",
    kind: "sphere",
    radius: 0.05,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  } as IAutoMoviePhysicalShape;
}

function pose(x: number): IAutoMovieRigidTransform {
  return { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

/**
 * A performer whose second segment is the left hand, carrying its own collider
 * and two welded from the fingers.
 */
function gripping(): IGripping {
  const places: (number | undefined)[] = [];
  places[AutoMovieEngineBoneIndex.hips] = 0;
  places[AutoMovieEngineBoneIndex.leftHand] = 1;
  return {
    member: {
      profile: {
        segments: [
          { bone: "hips", shapes: [sphere("hips")] },
          { bone: "leftHand", shapes: [sphere("hand"), sphere("index"), sphere("thumb")] },
        ],
        joints: [],
      },
      riders: [[0], [12, 25, 27]],
      targets: [
        { hips: pose(0), leftHand: pose(0.5) },
        { hips: pose(1), leftHand: pose(1.5) },
      ],
    },
    places,
  } as unknown as IGripping;
}

describe("colliders", () => {
  test("returns the segment's pose at the step and the colliders kept by their rider bone", () => {
    const seen: number[] = [];
    const result = colliders(gripping(), "leftHand", 1, (rider: number): boolean => {
      seen.push(rider);
      return rider !== 25;
    });
    assert.deepEqual(seen, [12, 25, 27]);
    assert.deepEqual(result.pose, pose(1.5));
    assert.deepEqual(
      result.shapes.map(({ id }) => id),
      ["hand", "thumb"],
    );
  });

  test("keeps every or no collider as `keep` says", () => {
    const all = colliders(gripping(), "leftHand", 0, () => true);
    assert.deepEqual(all.pose, pose(0.5));
    assert.equal(all.shapes.length, 3);
    assert.deepEqual(colliders(gripping(), "hips", 0, () => false).shapes, []);
  });
});
