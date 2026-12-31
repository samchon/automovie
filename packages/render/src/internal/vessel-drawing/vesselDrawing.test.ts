import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test, vi } from "vitest";

import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import { freezeStaticSceneTransforms } from "../scene-assembly/freezeStaticSceneTransforms";
import type { IDrivenNumber } from "../skeletal-pose/IDrivenNumber";
import { creasedNormals } from "./creasedNormals";
import { prepareFill } from "./prepareFill";
import { prepareStream } from "./prepareStream";

/** The least and the greatest corner of a mesh in the world. */
function boxOf(mesh: THREE.Mesh): THREE.Box3 {
  return new THREE.Box3().setFromObject(mesh, true);
}

describe("contents of a vessel", (): void => {
  for (const kind of ["fill", "stream"] as const)
    test(`draws a ${kind} through a frozen mount at the current attitude on the first write`, (): void => {
      function bind(frozen: boolean) {
        const root: THREE.Group = new THREE.Group();
        const mount: THREE.Group = new THREE.Group();
        const sibling: THREE.Group = new THREE.Group();
        const mesh: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry());
        root.add(mount.add(mesh), sibling);
        if (frozen) freezeStaticSceneTransforms(root);
        const driver: IDrivenNumber = kind === "fill"
          ? prepareFill({ type: "fill", part: "room", share: 0.46 }, mesh)
          : prepareStream({ type: "stream", part: "jet", speed: 0.3, falls: 0.1 }, mesh);
        // The same placement as the recorded seek. Use a running stream to test gravity there too.
        root.position.set(-0.2854939904891082, 0.8395139399006155, 0.39997324160871917);
        root.quaternion.set(0.15209179229475317, 0.0666103747394972, 0.08368246079496995, -0.9825621560231861).normalize();
        return () => {
          const untouched: THREE.Matrix4 = sibling.matrixWorld.clone();
          driver.write(kind === "fill" ? driver.rest - 0.11111111111111113 : 0.00012 / 0.8);
          assert.deepEqual(sibling.matrixWorld, untouched);
          const { position, normal } = mesh.geometry.attributes;
          assert.ok(position instanceof THREE.BufferAttribute && normal instanceof THREE.BufferAttribute);
          const result = {
            positions: position.array.slice(), normals: normal.array.slice(),
            attribute: position, version: position.version,
          };
          root.updateMatrixWorld(true);
          return result;
        };
      }
      const frozen = bind(true);
      const expected = bind(false)();
      const first = frozen();
      const next = frozen();
      assert.ok(expected.positions.length > 0);
      // Finish both writes before checking the first, so a later scene update cannot hide a stale cut.
      const differences = (actual: typeof first): number =>
        actual.positions.length !== expected.positions.length ? Infinity :
          Array.from(actual.positions).filter((value, i) => !Object.is(value, expected.positions[i])).length;
      assert.deepEqual([differences(first), differences(next)], [0, 0]);
      for (const actual of [first, next]) {
        assert.deepEqual(actual.positions, expected.positions);
        assert.deepEqual(actual.normals, expected.normals);
      }
      if (kind === "fill") {
        assert.equal(first.attribute, next.attribute);
        assert.equal(first.version, next.version);
      }
    });

  test("shades the entire lid with the cutting plane and keeps the wall crease", (): void => {
    const mesh: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry());
    const fill: IDrivenNumber = prepareFill({ type: "fill", part: "room", share: 0.5 }, mesh);
    fill.write(0.5);
    const position = mesh.geometry.getAttribute("position");
    const normal = mesh.geometry.getAttribute("normal");
    let lids: number = 0;
    let walls: number = 0;
    for (let at: number = 0; at < position.count; at += 3) {
      const top: boolean = position.getY(at) === position.getY(at + 1) &&
        position.getY(at) === position.getY(at + 2) && position.getY(at) > -0.5;
      if (top) ++lids;
      for (let i: number = at; i < at + 3; ++i) {
        if (top) {
          assert.equal(normal.getY(i), 1);
          assert.equal(Math.abs(normal.getX(i)) + Math.abs(normal.getZ(i)), 0);
        } else if (position.getY(i) > -0.5) {
          ++walls;
          assert.equal(Math.abs(normal.getY(i)), 0);
        }
      }
    }
    assert.equal(lids, 8);
    assert.ok(walls > 0);
  });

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
        const drawn: number = 3 * mesh.geometry.drawRange.count;
        return [position.array.slice(0, drawn), normal.array.slice(0, drawn)];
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
    assert.equal(mesh.geometry.drawRange.count, 0);
    assert.ok(mesh.geometry.boundingBox!.isEmpty());
    // The shape of the model is unchanged, and a second binding begins from it.
    assert.equal(shape.attributes.position!.count, 24);
    prepareFill({ type: "fill", part: "drink", share: 1 }, mesh).write(1);
    assert.ok(Math.abs(boxOf(mesh).max.y - 0.5) < 1e-6);
  });

  test("allocates buffers only for a cut larger than any before and draws the current one", (): void => {
    const mesh: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
    const fill: IDrivenNumber = prepareFill({ type: "fill", part: "drink", share: 0.5 }, mesh);
    let disposes: number = 0;
    mesh.geometry.addEventListener("dispose", (): void => {
      ++disposes;
    });
    // Cuts of several sizes: attributes are replaced exactly when one exceeds all before.
    let largest: number = 0;
    let grown: number = 0;
    for (const [tilt, share] of [
      [0, 0.5], [0, 0.25], [0, 0], [0, 0.75], [0.3, 0.5], [0.7, 0.9], [0.3, 0.1], [0, 0], [0, 0.5],
    ] as const) {
      mesh.rotation.z = tilt;
      fill.write(share);
      const { count: drawn } = mesh.geometry.drawRange;
      assert.equal(drawn === 0, share === 0);
      if (drawn > largest) {
        largest = drawn;
        ++grown;
      }
      const held = mesh.geometry.getAttribute("position");
      assert.ok(held instanceof THREE.BufferAttribute);
      assert.equal(held.array.length, 3 * largest);
      assert.equal(disposes, grown);
      // A reader of the whole attribute meets the current cut only.
      assert.equal(held.count, drawn);
      assert.equal(mesh.geometry.getAttribute("normal").count, drawn);
      assert.equal(mesh.geometry.clone().getAttribute("position").count, drawn);
      assert.equal(boxOf(mesh).isEmpty(), share === 0);
    }
    assert.ok(grown < 9);
  });

  test("releases the buffers of the drawn cut when its owner disposes it", (): void => {
    const shape: THREE.BufferGeometry = new THREE.BoxGeometry(1, 1, 1);
    const mesh: THREE.Mesh = new THREE.Mesh(shape);
    const owned: IOwnedResource[] = [];
    const fill: IDrivenNumber = prepareFill(
      { type: "fill", part: "drink", share: 0.5 },
      mesh,
      (resource): void => {
        owned.push(resource);
      },
    );
    let released: number = 0;
    let rests: number = 0;
    mesh.geometry.addEventListener("dispose", (): void => {
      ++released;
    });
    shape.addEventListener("dispose", (): void => {
      ++rests;
    });
    fill.write(0.25);
    fill.write(0.75);
    fill.write(0);
    fill.write(0.75);
    const grown: number = released;
    assert.equal(owned.length, 1);
    owned[0]!.dispose();
    // The one geometry that holds every GPU buffer is released, and the model keeps its own.
    assert.deepEqual([released - grown, rests], [1, 0]);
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
    const version = (): number =>
      (mesh.geometry.getAttribute("position") as THREE.BufferAttribute).version;
    const drawn: number = version();
    // The same flow in the same axes is the same tube, wherever the vessel goes.
    mesh.position.x = 3;
    stream.write(1e-4);
    assert.equal(version(), drawn);
    mesh.rotation.z = 0;
    stream.write(1e-4);
    assert.notDeepEqual(boxOf(mesh), new THREE.Box3(min, max));
    stream.write(0);
    assert.equal(mesh.geometry.attributes.position!.count, 0);
    assert.equal(mesh.geometry.drawRange.count, 0);
    assert.ok(boxOf(mesh).isEmpty());
    const dry: number = version();
    mesh.rotation.z = 1;
    stream.write(0);
    assert.equal(version(), dry);
  });

  test("writes a tube that fits into the buffers of the longest one before it", (): void => {
    function bind() {
      const mesh: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry());
      const stream: IDrivenNumber = prepareStream({ type: "stream", part: "jet", speed: 1, falls: 0.5 }, mesh);
      // A spout aimed higher throws farther and longer, and so along more places.
      return (flow: number, tilt: number) => {
        mesh.rotation.z = tilt;
        stream.write(flow);
        return mesh.geometry;
      };
    }
    /** What is drawn: the corners in the order of the triangles. */
    const corners = (geometry: THREE.BufferGeometry): number[][] => {
      const position = geometry.getAttribute("position");
      const { index, drawRange } = geometry;
      return Array.from({ length: index === null ? 0 : drawRange.count }, (_, at) => {
        const point: number = index!.getX(at);
        return [position.getX(point), position.getY(point), position.getZ(point)];
      });
    };
    const write = bind();
    let geometry: THREE.BufferGeometry | null = null;
    let released: number = 0;
    let replaced: number = 0;
    let points: number = 0;
    let joins: number = 0;
    const level: number = -Math.PI / 2;
    for (const [flow, tilt] of [
      [1e-4, level], [1e-4, Math.PI], [5e-5, level], [0, level],
      [1e-4, 0], [2e-4, Math.PI], [1e-4, level], [2e-4, 0],
    ] as const) {
      const next: THREE.BufferGeometry = write(flow, tilt);
      const fresh: THREE.BufferGeometry = bind()(flow, tilt);
      const count: number = fresh.getAttribute("position").count;
      const longer: boolean = count > points || fresh.drawRange.count > joins;
      points = Math.max(points, count);
      joins = Math.max(joins, fresh.drawRange.count);
      // Only a longer tube replaces the geometry, and the one before it is released.
      assert.equal(next !== geometry, longer);
      if (longer) {
        replaced += geometry === null ? 0 : 1;
        next.addEventListener("dispose", (): void => {
          ++released;
        });
        geometry = next;
      }
      assert.equal(released, replaced);
      assert.equal(next.getAttribute("position").count, count);
      assert.deepEqual(corners(next), corners(fresh));
      assert.deepEqual(next.boundingSphere, fresh.boundingSphere);
    }
    assert.equal(replaced, 1);
  });

  test("computes creasedNormals without string-key Array.join allocations", (): void => {
    const sphere: THREE.BufferGeometry = new THREE.SphereGeometry(1, 12, 8).toNonIndexed();
    const corners: Float32Array = sphere.getAttribute("position").array as Float32Array;
    const joinSpy = vi.spyOn(Array.prototype, "join");
    let normals: Float32Array;
    try {
      normals = creasedNormals(corners);
      assert.equal(joinSpy.mock.calls.length, 0);
    } finally {
      joinSpy.mockRestore();
    }
    assert.equal(normals.length, corners.length);
    for (let i: number = 0; i < corners.length; i += 3) {
      const dot: number =
        normals[i]! * corners[i]! +
        normals[i + 1]! * corners[i + 1]! +
        normals[i + 2]! * corners[i + 2]!;
      assert.ok(dot > 0.9, `expected outward normal at ${i}, dot=${dot}`);
    }
    sphere.dispose();
  });
});
