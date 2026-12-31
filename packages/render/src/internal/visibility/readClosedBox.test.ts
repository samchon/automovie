import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { readClosedBox } from "./readClosedBox";

describe("readClosedBox (#9275)", (): void => {
  test("reads an indexed or plain closed box wound either way", (): void => {
    const box: THREE.BoxGeometry = new THREE.BoxGeometry(2, 4, 6);
    const plain: THREE.BufferGeometry = box.toNonIndexed();
    const inside: THREE.BoxGeometry = new THREE.BoxGeometry(2, 4, 6);
    const index: number[] = [...(inside.index!.array as Uint16Array)];
    for (let at: number = 0; at < index.length; at += 3)
      [index[at], index[at + 1]] = [index[at + 1]!, index[at]!];
    inside.setIndex(index);
    for (const geometry of [box, plain, inside]) {
      const read: THREE.Box3 | null = readClosedBox(geometry);
      assert.ok(read !== null);
      assert.deepEqual(read.min.toArray(), [-1, -2, -3]);
      assert.deepEqual(read.max.toArray(), [1, 2, 3]);
    }
  });

  test("refuses every shape that could leave a hole in the cover", (): void => {
    const cases: Record<string, THREE.BufferGeometry> = {};
    const make = (): THREE.BoxGeometry => new THREE.BoxGeometry(2, 2, 2);
    const rewrite = (at: number, corners: number[]): THREE.BoxGeometry => {
      const geometry: THREE.BoxGeometry = make();
      const index: number[] = [...(geometry.index!.array as Uint16Array)];
      index.splice(at, corners.length, ...corners);
      geometry.setIndex(index);
      return geometry;
    };

    const short: THREE.BoxGeometry = make();
    short.setDrawRange(0, 33);
    cases.short = short;
    const late: THREE.BoxGeometry = make();
    late.setDrawRange(3, Infinity);
    cases.late = late;
    // The first face is (0,2,1) and (2,3,1): (0,2,3) faces the same way but
    // overlaps the first half and leaves a quarter of the face open.
    cases.overlapped = rewrite(3, [0, 2, 3]);
    cases.flipped = rewrite(0, [0, 1, 2]);
    cases.repeated = rewrite(3, [0, 2, 1]);
    cases.degenerate = rewrite(0, [0, 0, 1]);
    cases.beyond = rewrite(0, [99, 2, 1]);
    const moved: THREE.BoxGeometry = make();
    moved.getAttribute("position").setX(0, 0.5);
    cases.moved = moved;
    const broken: THREE.BoxGeometry = make();
    broken.getAttribute("position").setX(0, NaN);
    cases.broken = broken;
    cases.segmented = new THREE.BoxGeometry(2, 2, 2, 2, 1, 1);
    cases.flat = new THREE.BoxGeometry(2, 2, 0);
    cases.plane = new THREE.PlaneGeometry(2, 2);
    cases.sphere = new THREE.SphereGeometry(1);
    cases.empty = new THREE.BufferGeometry();

    for (const [name, geometry] of Object.entries(cases))
      assert.equal(readClosedBox(geometry), null, name);
  });
});
