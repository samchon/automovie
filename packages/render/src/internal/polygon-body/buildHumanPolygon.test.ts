import type { IAutoMovieHumanBindBone, IAutoMovieHumanBonePlacement } from "@automovie/interface";
import * as THREE from "three";

import { createHumanPolygonFixture } from "../../../../../tooling/test-runner/src/support/human/createHumanPolygonFixture";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildHumanPolygon } from "./buildHumanPolygon";

const fixture: ReturnType<typeof createHumanPolygonFixture> = createHumanPolygonFixture();

/**
 * A node that counts the world passes reaching it: `Object3D.updateWorldMatrix`
 * reads each child's `matrixWorldAutoUpdate` exactly once before descending.
 */
function witness(): [THREE.Object3D, () => number] {
  const node: THREE.Object3D = new THREE.Object3D();
  let reads: number = 0;
  Object.defineProperty(node, "matrixWorldAutoUpdate", {
    get: (): boolean => {
      ++reads;
      return true;
    },
  });
  return [node, (): number => reads];
}

describe("buildHumanPolygon", (): void => {
  test("draws the posed skeleton as a named surface with hidden diagnostic sections", (): void => {
    const drawing: ReturnType<typeof buildHumanPolygon> = buildHumanPolygon(fixture);
    try {
      assert.deepEqual(
        [drawing.object.name, drawing.surface.name, drawing.sections.name, drawing.sections.visible],
        ["human.polygon", "human.polygon.surface", "human.polygon.sections", false],
      );
      assert.ok(drawing.parts.has("head") && drawing.parts.has("chest"));
      // Every bone, emitted or not, is a scene node at its placement.
      for (const bone of fixture.bones) assert.ok(drawing.bones.has(bone.bone), bone.bone);
      assert.equal(drawing.drawAt, undefined);
    } finally {
      drawing.dispose();
    }
  });

  test("stages a presented draw before its single world refresh", (): void => {
    const drawing: ReturnType<typeof buildHumanPolygon> = buildHumanPolygon(fixture, {
      presentation: { subject: "actor", cues: [], poseAt: (): { posed: IAutoMovieHumanBonePlacement[] } => ({ posed: fixture.posed }) },
    });
    try {
      const [probe, passes] = witness();
      drawing.bones.get("head")?.add(probe);
      const position: THREE.Vector3 = new THREE.Vector3(1, 2, 3);
      const rotation: THREE.Quaternion = new THREE.Quaternion(0, 1, 0, 0);
      drawing.drawAt?.(0.5, { position, rotation });
      assert.equal(passes(), 1);
      const staged: THREE.Matrix4 = new THREE.Matrix4().compose(position, rotation, new THREE.Vector3(1, 1, 1));
      assert.deepEqual(drawing.object.matrixWorld.elements, staged.elements);
      const head: THREE.Object3D | undefined = drawing.bones.get("head");
      assert.ok(head !== undefined);
      // Bit-exact composition: the parent's world times the head's own local matrix.
      assert.deepEqual(head.matrixWorld.elements, new THREE.Matrix4().multiplyMatrices(drawing.surface.matrixWorld, head.matrix).elements);
    } finally {
      drawing.dispose();
    }
  });

  test("refuses a degenerate bone and a pose after dispose", (): void => {
    assert.throws(
      (): unknown => buildHumanPolygon({ ...fixture, bones: fixture.bones.map((bone: IAutoMovieHumanBindBone): IAutoMovieHumanBindBone => (bone.bone === "neck" ? { ...bone, radius: 0 } : bone)) }),
      /Invalid polygon skeleton bone: neck/u,
    );
    const drawing: ReturnType<typeof buildHumanPolygon> = buildHumanPolygon(fixture);
    drawing.dispose();
    drawing.dispose();
    assert.throws((): void => drawing.setPose({ posed: fixture.posed }), /disposed/u);
    assert.throws((): void => drawing.setPartColors({ head: 0xffffff }), /disposed/u);
  });
});
