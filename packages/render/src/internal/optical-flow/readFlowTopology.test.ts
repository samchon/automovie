import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IFlowState } from "./IFlowState";
import { readFlowTopology } from "./readFlowTopology";

describe("readFlowTopology", (): void => {
  test("keeps an indexed sheet that bends and ends one that is recut", (): void => {
    const topologies: IFlowState["topologies"] = new WeakMap();
    const sheet: THREE.PlaneGeometry = new THREE.PlaneGeometry();
    const before: string = readFlowTopology(topologies, sheet);
    sheet.getAttribute("position").setZ(0, 1);
    sheet.getAttribute("position").needsUpdate = true;
    assert.equal(readFlowTopology(topologies, sheet), before);
    assert.equal(readFlowTopology(topologies, new THREE.PlaneGeometry()), before);
    const index: THREE.BufferAttribute = sheet.index!;
    index.setX(0, index.getX(1));
    index.needsUpdate = true;
    assert.notEqual(readFlowTopology(topologies, sheet), before);
  });

  test("ends a sheet without an index when its positions are written", (): void => {
    const topologies: IFlowState["topologies"] = new WeakMap();
    const sheet: THREE.BufferGeometry = new THREE.PlaneGeometry().toNonIndexed();
    const before: string = readFlowTopology(topologies, sheet);
    assert.equal(readFlowTopology(topologies, sheet), before);
    sheet.getAttribute("position").needsUpdate = true;
    assert.notEqual(readFlowTopology(topologies, sheet), before);
  });
});
