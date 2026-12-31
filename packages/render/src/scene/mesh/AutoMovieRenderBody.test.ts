import type { IAutoMovieResolvedRig } from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { freezeStaticSceneTransforms } from "../../internal/scene-assembly/freezeStaticSceneTransforms";
import { AutoMovieRenderBody } from "./AutoMovieRenderBody";

function bind(rig: IAutoMovieResolvedRig, freeze: boolean) {
  const object: THREE.Group = new THREE.Group();
  const room: THREE.BoxGeometry = new THREE.BoxGeometry();
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  const mesh: THREE.Mesh = new THREE.Mesh(room, material);
  mesh.name = "liquid";
  object.add(new THREE.Group().add(mesh));
  if (freeze) freezeStaticSceneTransforms(object);
  const binding = AutoMovieRenderBody.bind({
    object,
    bones: new Map(),
    parts: new Map([["room", mesh]]),
    outputs: [{ channel: "amount", factor: 1, to: { type: "fill", part: "room", share: 0.25 } }],
  }, { rig });
  assert.deepEqual(binding.bare, []);
  assert.deepEqual(binding.silent, []);
  return {
    place(second: number) {
      const turn: THREE.Quaternion = new THREE.Quaternion(second, 0, second / 2, 1).normalize();
      binding.write({
        type: "present",
        frames: Float64Array.of(second, 0, 0, turn.x, turn.y, turn.z, turn.w),
        values: Float64Array.of(second), velocities: null, rates: null, loose: [], looseSpeeds: null, cells: [],
      });
      object.updateMatrixWorld(true);
      const visible: string[] = [];
      object.traverseVisible((node): void => {
        if (node instanceof THREE.Mesh) visible.push(node.name);
      });
      assert.deepEqual(visible, ["liquid"]);
      const matrix: number[] = mesh.matrixWorld.toArray();
      assert.ok(matrix.every((entry): boolean => Math.abs(entry) <= 3.4028234663852886e38));
      // A fill keeps its largest buffers, and the draw range holds the cut it shows.
      const bytes = (name: string): Uint8Array => {
        const attribute = mesh.geometry.getAttribute(name);
        const { count } = mesh.geometry.drawRange;
        assert.ok(attribute instanceof THREE.BufferAttribute && count > 0 && count <= attribute.count);
        const { array } = attribute;
        return new Uint8Array(array.buffer, array.byteOffset, 3 * count * array.BYTES_PER_ELEMENT).slice();
      };
      return {
        visible, matrix, weights: mesh.morphTargetInfluences?.slice(),
        positions: bytes("position"), normals: bytes("normal"),
      };
    },
    dispose(): void {
      mesh.geometry.dispose();
      room.dispose();
      material.dispose();
    },
  };
}

test("a bound fill agrees on reverse seeks, a key between frames and every native frame", (): void => {
  const admitted = AutoMovieKinematicsRigAdmission.admit({ rig: {
    type: "rig", id: "carrier", links: [{ id: "root", mass: null, solids: [] }], joints: [],
    channels: [{ id: "amount", unit: "share", range: null, rest: 0 }],
  } });
  assert.ok(admitted.success);
  const rig: IAutoMovieResolvedRig = admitted.value;
  const drawing = bind(rig, true);
  // The midpoint is a native frame. The last interior key is halfway between frames.
  const keys: number[] = [0, 3 / 30, 4.5 / 30, 6 / 30];
  try {
    function place(second: number) {
      const reference = bind(rig, false);
      try {
        const actual = drawing.place(second);
        assert.deepEqual(actual, reference.place(second));
        return actual;
      } finally {
        reference.dispose();
      }
    }
    const seeks = new Map(keys.map((second) => [second, place(second)] as const));
    for (const second of [...keys].reverse()) assert.deepEqual(place(second), seeks.get(second));
    let previous: Uint8Array | undefined;
    for (let frame: number = 0; frame < 6; ++frame) {
      const second: number = frame / 30;
      const actual = place(second);
      if (seeks.has(second)) assert.deepEqual(actual, seeks.get(second));
      if (previous) assert.notDeepEqual(actual.positions, previous);
      previous = actual.positions;
    }
  } finally {
    drawing.dispose();
  }
});
