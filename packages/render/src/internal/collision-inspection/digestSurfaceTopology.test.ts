import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { digestRasterBytes } from "../raster-processing/digestRasterBytes";
import { digestSurfaceTopology } from "./digestSurfaceTopology";

describe("digestSurfaceTopology", (): void => {
  test("matches the reference indexed and unindexed byte digests without per-element getX calls", (): void => {
    const indexed: THREE.BufferGeometry = new THREE.BoxGeometry(1, 2, 3);
    const idxAttr: THREE.BufferAttribute = indexed.getIndex()!;
    const refIdx: Uint32Array = new Uint32Array(idxAttr.count + 1);
    refIdx[0] = indexed.getAttribute("position").count;
    for (let i: number = 0; i < idxAttr.count; ++i) refIdx[i + 1] = idxAttr.getX(i);
    const expectedIndexed: string = digestRasterBytes(new Uint8Array(refIdx.buffer));

    let indexGetXCalls: number = 0;
    idxAttr.getX = (): number => {
      ++indexGetXCalls;
      return 0;
    };
    assert.equal(digestSurfaceTopology(indexed), expectedIndexed);
    // Old code called `source.getX(i)` for every index element (36 calls on a box).
    assert.equal(indexGetXCalls, 0);

    const unindexed: THREE.BufferGeometry = indexed.toNonIndexed();
    const posAttr: THREE.BufferAttribute = unindexed.getAttribute("position") as THREE.BufferAttribute;
    const refPos: Float64Array = new Float64Array(posAttr.count * 3);
    for (let i: number = 0; i < posAttr.count; ++i) {
      refPos[i * 3] = posAttr.getX(i);
      refPos[i * 3 + 1] = posAttr.getY(i);
      refPos[i * 3 + 2] = posAttr.getZ(i);
    }
    const expectedUnindexed: string = digestRasterBytes(new Uint8Array(refPos.buffer));

    let posGetXCalls: number = 0;
    posAttr.getX = (): number => {
      ++posGetXCalls;
      return 0;
    };
    assert.equal(digestSurfaceTopology(unindexed), expectedUnindexed);
    // Old code called `position.getX(i)` for every vertex (36 calls on an unindexed box).
    assert.equal(posGetXCalls, 0);

    indexed.dispose();
    unindexed.dispose();
  });
});
