import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { divideEdges } from "./divideEdges";

test("divides the longest edge while preserving area and testing each triangle once", (): void => {
  for (const width of [4, 8]) {
    const plane = new THREE.PlaneGeometry(width, 4, width / 2, 2);
    let probes: number = 0;
    const divided = divideEdges(plane, (a, b): number => {
      ++probes;
      return a.distanceTo(b);
    }, 0.5);
    try {
      const index = divided.index!;
      assert.ok(index.count > plane.index!.count);
      // Each split adds one leaf and visits two children, each with three edges.
      assert.ok(probes <= 2 * index.count - plane.index!.count);
      const positions = divided.getAttribute("position");
      const point = (i: number): THREE.Vector3 =>
        new THREE.Vector3().fromBufferAttribute(positions, index.getX(i));
      let area: number = 0;
      for (let i: number = 0; i < index.count; i += 3) {
        const a = point(i), b = point(i + 1), c = point(i + 2);
        assert.ok(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) <= 0.5);
        const cross = b.sub(a).cross(c.sub(a));
        assert.ok(cross.z > 0);
        area += cross.z / 2;
      }
      assert.equal(area, width * 4);
    } finally {
      divided.dispose();
      plane.dispose();
    }
  }
});
