import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IDrivenNumber } from "../skeletal-pose/IDrivenNumber";
import { prepareFill } from "./prepareFill";
import { prepareStream } from "./prepareStream";

/** The least and the greatest corner of a mesh in the world. */
function boxOf(mesh: THREE.Mesh): THREE.Box3 {
  return new THREE.Box3().setFromObject(mesh, true);
}

describe("contents of a vessel", (): void => {
  test("seeking a fill in either direction draws the same cut as a fresh placement", (): void => {
    function bind() {
      const mesh: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry());
      const fill: IDrivenNumber = prepareFill({ type: "fill", part: "room", share: 0 }, mesh);
      return (share: number, tilt: number) => {
        mesh.rotation.z = tilt;
        fill.write(share);
        const { position, normal } = mesh.geometry.attributes;
        assert.ok(position instanceof THREE.BufferAttribute && normal instanceof THREE.BufferAttribute);
        const version: number = position.version;
        mesh.position.x += 1;
        fill.write(share);
        assert.equal(mesh.geometry.attributes.position, position);
        assert.equal(position.version, version);
        return [position.array.slice(), normal.array.slice()];
      };
    }
    for (const keys of [
      [[0.25, 0], [0.25000075, 0], [0.2500015, 0]],
      [[0.25, 0], [0.25, 7.5e-7], [0.25, 1.5e-6]],
      [[0, 0], [5e-7, 0], [1, 0]],
    ] as const) {
      const write = bind();
      const fresh = keys.map(([share, tilt]) => bind()(share, tilt));
      assert.notDeepEqual(fresh[0], fresh[1]);
      for (const index of [0, 1, 2, 2, 1, 0, 2, 0, 1]) {
        const [share, tilt] = keys[index]!;
        assert.deepEqual(write(share, tilt), fresh[index]);
      }
    }
  });

  test("draws the full share of a part below a level plane, however the part is turned", (): void => {
    const shape: THREE.BufferGeometry = new THREE.BoxGeometry(1, 1, 1);
    const mesh: THREE.Mesh = new THREE.Mesh(shape);
    const fill: IDrivenNumber = prepareFill({ type: "fill", part: "drink", share: 0.25 }, mesh);
    fill.write(fill.rest);
    assert.ok(Math.abs(boxOf(mesh).max.y + 0.25) < 1e-6);
    // The vessel lies on its side, and the plane stays level.
    mesh.rotation.z = Math.PI / 2;
    fill.write(0.5);
    const { min, max }: THREE.Box3 = boxOf(mesh);
    assert.ok(Math.abs(max.y) < 1e-6 && Math.abs(min.y + 0.5) < 1e-6 && Math.abs(max.x - 0.5) < 1e-6);
    fill.write(0);
    assert.equal(mesh.geometry.attributes.position!.count, 0);
    // The shape of the model is unchanged, and a second binding begins from it.
    assert.equal(shape.attributes.position!.count, 24);
    prepareFill({ type: "fill", part: "drink", share: 1 }, mesh).write(1);
    assert.ok(Math.abs(boxOf(mesh).max.y - 0.5) < 1e-6);

    // Replacing attributes on vertex-count change disposes the prior GPU VBOs.
    let disposes: number = 0;
    const growFill: IDrivenNumber = prepareFill({ type: "fill", part: "drink", share: 0.25 }, mesh);
    mesh.geometry.addEventListener("dispose", (): void => {
      ++disposes;
    });
    growFill.write(0.25);
    const afterFirst: number = disposes;
    growFill.write(0);
    assert.equal(mesh.geometry.attributes.position!.count, 0);
    assert.ok(disposes > afterFirst);
  });

  test("lets a stream fall straight down in the world and ends it where it is stated", (): void => {
    const mesh: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry());
    // The spout points along x of the world.
    mesh.rotation.z = -Math.PI / 2;
    mesh.position.set(0, 2, 0);
    const stream: IDrivenNumber = prepareStream({ type: "stream", part: "jet", speed: 1, falls: 0.5 }, mesh);
    stream.write(1e-4);
    const { min, max }: THREE.Box3 = boxOf(mesh);
    // It falls 0.5 m in 0.32 s, and so it comes 0.32 m far, give or take its radius of 6 mm.
    assert.ok(Math.abs(min.y - 1.5) < 0.006 && Math.abs(max.x - Math.sqrt(1 / 9.80665)) < 0.006);
    stream.write(0);
    assert.equal(mesh.geometry.attributes.position!.count, 0);
  });
});
