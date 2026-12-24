import assert from "node:assert/strict";
import type { IAutoMovieRigidTransform, IAutoMovieRigSolid } from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderPreparedModel } from "../../scene/mesh/AutoMovieRenderPreparedModel";
import { modelRigSolids } from "./modelRigSolids";

function at(x: number, y: number, z: number): IAutoMovieRigidTransform {
  return { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

describe("modelRigSolids", (): void => {
  test("draws every form of a solid in its link, and moves it by the frames of a sample", (): void => {
    const tetrahedron: readonly number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1];
    const solids: IAutoMovieRigSolid[] = [
      { kind: "box", id: "box", material: "wood", transform: at(0, 1, 0), halfExtents: { x: 0.5, y: 1, z: 0.25 } },
      { kind: "sphere", id: "sphere", material: "wood", transform: at(0, 0, 0), radius: 1 },
      { kind: "capsule", id: "capsule", material: "wood", transform: at(0, 0, 0), radius: 0.5, halfLength: 1 },
      { kind: "capsule", id: "ball", material: "wood", transform: at(0, 0, 0), radius: 0.5, halfLength: 0 },
      { kind: "cylinder", id: "cylinder", material: "wood", transform: at(0, 0, 0), radius: 0.5, halfLength: 1 },
      { kind: "hull", id: "hull", material: "wood", transform: at(0, 0, 0),
        points: [0, 3, 6, 9].map((i) => ({ x: tetrahedron[i]!, y: tetrahedron[i + 1]!, z: tetrahedron[i + 2]! })) },
      { kind: "mesh", id: "mesh", material: "wood", transform: at(0, 0, 0), closed: true,
        positions: Float64Array.from(tetrahedron), indices: Uint32Array.of(0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3) },
    ];
    const admitted = AutoMovieKinematicsRigAdmission.admit({ rig: {
      type: "rig", id: "arm", location: { file: "rigs.ts", line: 1, column: 1 },
      links: [{ id: "post", mass: null, solids: [] }, { id: "arm", mass: null, solids }],
      joints: [{ id: "arm", parent: "post", child: "arm", frame: at(0, 2, 0),
        motion: { type: "axes", axes: [{ id: "swing", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0 }] } }],
      materials: [{ id: "wood" }],
    } });
    assert.ok(admitted.success);
    const drawn = modelRigSolids(admitted.value);
    assert.ok(drawn.success);
    const { model, joints } = drawn.value;
    assert.deepEqual(joints, [
      { id: "post", parts: [], axes: [] },
      { id: "arm", parts: solids.map(({ id }) => id), axes: [] },
    ]);
    assert.deepEqual(model.parts[0]!.transform!.translation, { x: 0, y: 3, z: 0 });

    const instance = AutoMovieRenderPreparedModel.prepare(model).instantiate();
    const binding = instance.bindBody({ rig: admitted.value, joints });
    assert.deepEqual(binding.bare, []);
    // The post stands at x = 5, and the arm is turned by a quarter about y.
    binding.write({ type: "present", frames: Float64Array.of(5, 0, 0, 0, 0, 0, 1, 5, 2, 0, 0, Math.SQRT1_2, 0, Math.SQRT1_2),
      values: Float64Array.of(90), velocities: null, rates: null, loose: [], looseSpeeds: null, cells: [] });
    binding.object.updateWorldMatrix(true, true);
    const sizes: Readonly<Record<string, readonly number[]>> = {
      box: [0.5, 2, 1], sphere: [2, 2, 2], capsule: [1, 3, 1], ball: [1, 1, 1], cylinder: [1, 2, 1], hull: [1, 1, 1], mesh: [1, 1, 1],
    };
    for (const [id, size] of Object.entries(sizes)) {
      const box: THREE.Box3 = new THREE.Box3().setFromObject(instance.model.parts.get(id)!, true);
      // The facets of a round solid lie at most a few millimetres inside it.
      for (const [axis, value] of box.getSize(new THREE.Vector3()).toArray().entries())
        assert.ok(value <= size[axis]! + 1e-6 && value >= size[axis]! - 0.02, `${id}: ${value} along ${axis}`);
    }
  });

  test("leaves out a solid without a face, and names it", (): void => {
    const admitted = AutoMovieKinematicsRigAdmission.admit({ rig: {
      type: "rig", id: "sheet", location: { file: "rigs.ts", line: 1, column: 1 }, joints: [], materials: [{ id: "wood" }],
      links: [{ id: "sheet", mass: null, solids: [{ kind: "mesh", id: "empty", material: "wood", transform: at(0, 0, 0),
        closed: false, positions: new Float64Array(9), indices: new Uint32Array(0) }] }],
    } });
    assert.ok(admitted.value !== null);
    const drawn = modelRigSolids(admitted.value);
    const kept: number = admitted.value.rig.links[0]!.solids.length;
    assert.equal(drawn.success ? 0 : drawn.errors.length, kept);
    assert.deepEqual(drawn.value.model.parts, []);
  });
});
