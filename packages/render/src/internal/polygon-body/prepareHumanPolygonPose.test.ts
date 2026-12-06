import type { IAutoMovieHumanBonePlacement } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { indexHumanPolygonPose } from "./indexHumanPolygonPose";
import { prepareHumanPolygonPose } from "./prepareHumanPolygonPose";

const chest: IAutoMovieHumanBonePlacement = { bone: "chest", position: [1, 2, 3], rotation: [0, 0, Math.SQRT1_2, Math.SQRT1_2] };
const head: IAutoMovieHumanBonePlacement = { bone: "head", position: [0, 4, 0], rotation: [0, 0, 0, 1] };

interface IBound {
  apply: ReturnType<typeof prepareHumanPolygonPose>;
  drawing: THREE.Group;
  chestTarget: THREE.Group;
  headTarget: THREE.Group;
}

/** A drawing whose chest target hangs directly under it and whose head target sits in a surface group, as the polygon builds it. */
function bind(opening: IAutoMovieHumanBonePlacement[] = [chest, head]): IBound {
  const drawing: THREE.Group = new THREE.Group();
  const surface: THREE.Group = new THREE.Group();
  const chestTarget: THREE.Group = new THREE.Group();
  const headTarget: THREE.Group = new THREE.Group();
  drawing.add(chestTarget, surface);
  surface.add(headTarget);
  const required: string[] = ["chest", "head"];
  const apply: ReturnType<typeof prepareHumanPolygonPose> = prepareHumanPolygonPose(
    drawing,
    new Map([
      ["chest", [chestTarget]],
      ["head", [headTarget]],
    ]),
    required,
    indexHumanPolygonPose(opening, required),
    2,
  );
  return { apply, drawing, chestTarget, headTarget };
}

function expectVector(actual: THREE.Vector3, x: number, y: number, z: number): void {
  assert.ok(actual.distanceTo(new THREE.Vector3(x, y, z)) < 1e-12, `${actual.toArray()} != ${[x, y, z]}`);
}

describe("prepareHumanPolygonPose", (): void => {
  test("moves the chest centre back along its placed depth axis and keeps the back fixed", (): void => {
    const { apply, chestTarget } = bind();
    apply({ posed: [chest, head], compression: 1 });
    // The placed +X depth axis is world +Y under a quarter turn about Z.
    expectVector(chestTarget.position, 1, 1.5, 3);
    expectVector(chestTarget.scale, 0.5, 1, 1);
    expectVector(chestTarget.localToWorld(new THREE.Vector3(-1, 0, 0)), 1, 1, 3);
    expectVector(chestTarget.localToWorld(new THREE.Vector3(1, 0, 0)), 1, 2, 3);
  });

  test("clamps compression to the chest depth and restores the uncompressed target", (): void => {
    const { apply, chestTarget } = bind();
    apply({ posed: [chest, head], compression: 5 });
    expectVector(chestTarget.position, 1, 1, 3);
    expectVector(chestTarget.scale, 0, 1, 1);
    apply({ posed: [chest, head], compression: -1 });
    expectVector(chestTarget.position, 1, 2, 3);
    expectVector(chestTarget.scale, 1, 1, 1);
    apply({ posed: [chest, head], compression: 1 });
    apply({ posed: [chest, head] });
    expectVector(chestTarget.position, 1, 2, 3);
    expectVector(chestTarget.scale, 1, 1, 1);
    assert.deepEqual(chest.position, [1, 2, 3]);
  });

  test("leaves a surface-grouped target's composition to the drawing's one world pass", (): void => {
    // The pre-#4762 pose composed every target's local matrix on every sample, so
    // its world flag was raised before the world pass; the bound slots defer it.
    const { apply, drawing, headTarget } = bind();
    const moved: IAutoMovieHumanBonePlacement = { ...head, position: [0, 5, 0] };
    apply({ posed: [chest, moved] });
    assert.equal(headTarget.matrixWorldNeedsUpdate, false);
    assert.deepEqual(headTarget.matrix.elements, new THREE.Matrix4().elements);
    drawing.updateWorldMatrix(true, true);
    assert.deepEqual(
      headTarget.matrixWorld.elements,
      new THREE.Matrix4().compose(new THREE.Vector3(0, 5, 0), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)).elements,
    );
  });

  test("places shuffled and extra-joint samples by name exactly as ordered ones", (): void => {
    const ordered: IBound = bind();
    const shuffled: IBound = bind();
    const moved: IAutoMovieHumanBonePlacement = { ...head, position: [0, 6, 1] };
    ordered.apply({ posed: [chest, moved] });
    shuffled.apply({ posed: [{ bone: "extra", position: [0, 0, 0], rotation: [0, 0, 0, 1] }, moved, chest] });
    assert.deepEqual(shuffled.headTarget.position.toArray(), ordered.headTarget.position.toArray());
    assert.deepEqual(shuffled.chestTarget.quaternion.toArray(), ordered.chestTarget.quaternion.toArray());
  });

  test("refuses an ordered sample with a non-unit rotation before changing the drawing", (): void => {
    const { apply, headTarget } = bind();
    assert.throws((): void => apply({ posed: [chest, { ...head, rotation: [0, 0, 0, 2] }] }), /Invalid or duplicate polygon placement: head/u);
    assert.throws((): void => apply({ posed: [chest] }), /Missing polygon placement: head/u);
    assert.deepEqual(headTarget.position.toArray(), [0, 0, 0]);
  });
});
