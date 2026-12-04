import type { IAutoMovieHumanBonePlacement } from "@automovie/interface";
import { Group, Vector3 } from "three";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { indexHumanPolygonPose } from "./indexHumanPolygonPose";
import { prepareHumanPolygonPose } from "./prepareHumanPolygonPose";

describe("polygon chest compression", () => {
  test("moves the center along the placed depth axis and keeps the back fixed", () => {
    const { apply, chest, target } = bindChest();
    apply({ posed: [chest], compression: 1 });

    expectVector(target.position, 1, 1.5, 3);
    expectVector(target.scale, 0.5, 1, 1);
    expectVector(target.localToWorld(new Vector3(-1, 0, 0)), 1, 1, 3);
    expectVector(target.localToWorld(new Vector3(1, 0, 0)), 1, 2, 3);
  });

  test("clamps at both depth bounds and restores the uncompressed target", () => {
    const { apply, chest, target } = bindChest();
    apply({ posed: [chest], compression: 5 });
    expectVector(target.position, 1, 1, 3);
    expectVector(target.scale, 0, 1, 1);

    apply({ posed: [chest], compression: -1 });
    expectVector(target.position, 1, 2, 3);
    expectVector(target.scale, 1, 1, 1);

    apply({ posed: [chest], compression: 1 });
    apply({ posed: [chest] });
    expectVector(target.position, 1, 2, 3);
    expectVector(target.scale, 1, 1, 1);
    assert.deepEqual(chest.position, [1, 2, 3]);
  });
});

function bindChest() {
  const drawing = new Group();
  const target = new Group();
  drawing.add(target);
  const chest: IAutoMovieHumanBonePlacement = {
    bone: "chest",
    position: [1, 2, 3],
    rotation: [0, 0, Math.SQRT1_2, Math.SQRT1_2],
  };
  const required = [chest.bone];
  const apply = prepareHumanPolygonPose(
    drawing,
    new Map([[chest.bone, [target]]]),
    required,
    indexHumanPolygonPose([chest], required),
    2,
  );
  return { apply, chest, target };
}

function expectVector(actual: Vector3, x: number, y: number, z: number): void {
  const expected = new Vector3(x, y, z);
  assert.ok(
    actual.distanceTo(expected) < 1e-12,
    `${actual.toArray()} != ${expected.toArray()}`,
  );
}
