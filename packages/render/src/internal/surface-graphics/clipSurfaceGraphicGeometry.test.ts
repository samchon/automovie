import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { clipSurfaceGraphicGeometry } from "./clipSurfaceGraphicGeometry";
import { createSurfaceGraphicQuad } from "./createSurfaceGraphicQuad";
import { cutSurfaceOutline } from "./cutSurfaceOutline";

type ITriangle = [THREE.Vector3, THREE.Vector3, THREE.Vector3];

function triangles(geometry: THREE.BufferGeometry): ITriangle[] {
  const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = geometry.getAttribute("position");
  const corner = (i: number): THREE.Vector3 => new THREE.Vector3().fromBufferAttribute(position, i);
  const out: ITriangle[] = [];
  for (let i: number = 0; i < position.count; i += 3) out.push([corner(i), corner(i + 1), corner(i + 2)]);
  return out;
}

describe("clipSurfaceGraphicGeometry", (): void => {
  test("keeps exactly the part inside the outline, with every attribute interpolated linearly", (): void => {
    // A 2 m square face, u = (x + 1) / 2 and v = (z + 1) / 2, clipped to the central 1 m diamond.
    const quad: THREE.BufferGeometry = createSurfaceGraphicQuad(2, 2, { x: 0, y: 0, width: 1, height: 1 });
    let disposed: boolean = false;
    quad.addEventListener("dispose", (): void => {
      disposed = true;
    });
    const clipped: THREE.BufferGeometry = clipSurfaceGraphicGeometry(quad, cutSurfaceOutline([
      { x: 0, z: -0.5 },
      { x: 0.5, z: 0 },
      { x: 0, z: 0.5 },
      { x: -0.5, z: 0 },
    ]));
    assert.equal(disposed, true);
    assert.equal(clipped.getIndex(), null);
    let area: number = 0;
    for (const [a, b, c] of triangles(clipped)) area += new THREE.Triangle(a, b, c).getArea();
    // The diamond's area is half of its 1 m bounding square.
    assert.ok(Math.abs(area - 0.5) < 1e-6);
    const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = clipped.getAttribute("position");
    const uv: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = clipped.getAttribute("uv");
    for (let i: number = 0; i < position.count; ++i) {
      const x: number = position.getX(i);
      const z: number = position.getZ(i);
      assert.ok(Math.abs(x) + Math.abs(z) <= 0.5 + 1e-6);
      assert.ok(Math.abs(uv.getX(i) - (x + 1) / 2) < 1e-6 && Math.abs(uv.getY(i) - (z + 1) / 2) < 1e-6);
      assert.equal(clipped.getAttribute("normal").getY(i), 1);
    }
  });

  test("keeps each piece's winding toward +Y, whichever way the outline runs, dropping slivers along a shared diagonal", (): void => {
    // The outline's triangulation and the quad's both cut along x = z, which leaves
    // each quad triangle a zero-area piece in the cell across that line.
    const outline: { x: number; z: number }[] = [
      { x: -0.25, z: -0.25 },
      { x: 0.25, z: -0.25 },
      { x: 0.25, z: 0.25 },
      { x: -0.25, z: 0.25 },
    ];
    for (const contour of [outline, [...outline].reverse()]) {
      const clipped: THREE.BufferGeometry = clipSurfaceGraphicGeometry(createSurfaceGraphicQuad(1, 1, { x: 0, y: 0, width: 1, height: 1 }), cutSurfaceOutline(contour));
      const pieces: ITriangle[] = triangles(clipped);
      assert.ok(pieces.length > 0);
      let area: number = 0;
      for (const [a, b, c] of pieces) {
        const y: number = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).y;
        assert.ok(y > 0);
        area += y / 2;
      }
      // The half-metre square outline.
      assert.ok(Math.abs(area - 0.25) < 1e-6);
    }
  });

  test("leaves nothing of geometry wholly outside the outline", (): void => {
    const clipped: THREE.BufferGeometry = clipSurfaceGraphicGeometry(createSurfaceGraphicQuad(1, 1, { x: 0, y: 0, width: 0.25, height: 0.25 }), cutSurfaceOutline([
      { x: 0.25, z: 0.25 },
      { x: 0.5, z: 0.25 },
      { x: 0.5, z: 0.5 },
    ]));
    assert.equal(clipped.getAttribute("position").count, 0);
  });

  test("precomputes cell bounds once instead of per graphic triangle", (): void => {
    // 20 disjoint graphic triangles wholly outside 10 outline cells.
    const pos: number[] = [];
    const norm: number[] = [];
    for (let t: number = 0; t < 20; ++t) {
      pos.push(-10 - t, 0, -10, -9.5 - t, 0, -10, -10 - t, 0, -9.5);
      norm.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
    }
    const geo: THREE.BufferGeometry = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(norm, 3));
    let cellVertexReads: number = 0;
    const baseCells = cutSurfaceOutline([
      { x: 0, z: 0 },
      { x: 1, z: 0 },
      { x: 1, z: 1 },
      { x: 0, z: 1 },
    ]);
    const tracked = baseCells.map((cell) => ({
      ...cell,
      get a(): typeof cell.a {
        ++cellVertexReads;
        return cell.a;
      },
    }));
    const clipped: THREE.BufferGeometry = clipSurfaceGraphicGeometry(geo, tracked);
    assert.equal(clipped.getAttribute("position").count, 0);
    // Old code accessed `cell.a` 4x per triangle x cell (160 reads for 20 triangles x 2 cells).
    assert.equal(cellVertexReads, baseCells.length);
  });
});
