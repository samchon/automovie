import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { clipSurfaceGraphicGeometry } from "./clipSurfaceGraphicGeometry";
import { createSurfaceGraphicQuad } from "./createSurfaceGraphicQuad";
import { cutSurfaceOutline } from "./cutSurfaceOutline";
import type { ISurfaceClip } from "./ISurfaceClip";
import { prepareSurfaceClip } from "./prepareSurfaceClip";
import type { ISurfaceOutlineCell } from "./ISurfaceOutlineCell";

type ITriangle = [THREE.Vector3, THREE.Vector3, THREE.Vector3];

function triangles(geometry: THREE.BufferGeometry): ITriangle[] {
  const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = geometry.getAttribute("position");
  const corner = (i: number): THREE.Vector3 => new THREE.Vector3().fromBufferAttribute(position, i);
  const out: ITriangle[] = [];
  for (let i: number = 0; i < position.count; i += 3) out.push([corner(i), corner(i + 1), corner(i + 2)]);
  return out;
}

describe("clipSurfaceGraphicGeometry", (): void => {
  test("visits local cells once per small graphic and keeps declared piece order", (): void => {
    const counts: number[] = [];
    const limits: number[] = [];
    for (const size of [256, 512]) {
      const cells: ISurfaceOutlineCell[] = [];
      const positions: number[] = [];
      for (let i: number = 0; i < size; ++i) {
        const x: number = ((i * 13) % size) * 2;
        cells.push({
          a: new THREE.Vector2(x, 0),
          b: new THREE.Vector2(x + 1, 0),
          c: new THREE.Vector2(x, 1),
        });
        positions.push(x, 0, 0, x + 1, 0, 0, x, 0, 1);
      }
      const draw = (): THREE.BufferGeometry => new THREE.BufferGeometry().setAttribute(
        "position", new THREE.Float32BufferAttribute(positions, 3),
      );
      let reads: number = 0;
      const clip: ISurfaceClip = prepareSurfaceClip(cells);
      function counted(values: number[]): number[] {
        return new Proxy(values, {
          get(table, key): unknown {
            if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
            return Reflect.get(table, key, table);
          },
        });
      }
      function countBounds(node: ISurfaceClip["tree"]): void {
        node.low = counted(node.low);
        node.high = counted(node.high);
        if (node.type === "branch") {
          countBounds(node.left);
          countBounds(node.right);
        } else {
          for (const entry of node.triangles) {
            entry.low = counted(entry.low);
            entry.high = counted(entry.high);
          }
        }
      }
      countBounds(clip.tree);
      const clipped: THREE.BufferGeometry = clipSurfaceGraphicGeometry(draw(), clip);
      assert.deepEqual(Array.from(clipped.getAttribute("position").array), positions);
      counts.push(reads);
      limits.push(size * (8 * Math.log2(size) + 48));
      // One large triangle covers all cells. Pieces must follow the shuffled input.
      const large: THREE.BufferGeometry = new THREE.BufferGeometry().setAttribute(
        "position", new THREE.Float32BufferAttribute([-1, 0, -1, size * 8, 0, -1, -1, 0, 8], 3),
      );
      const pieces = triangles(clipSurfaceGraphicGeometry(large, clip));
      assert.deepEqual(pieces.map(([a, b, c]) => Math.min(a.x, b.x, c.x)), cells.map(({ a }) => a.x));
    }
    assert.ok(counts.every((n, i) => n <= limits[i]!), JSON.stringify({ counts, limits }));
  });

  test("keeps exactly the part inside the outline, with every attribute interpolated linearly", (): void => {
    // A 2 m square face, u = (x + 1) / 2 and v = (z + 1) / 2, clipped to the central 1 m diamond.
    const quad: THREE.BufferGeometry = createSurfaceGraphicQuad(2, 2, { x: 0, y: 0, width: 1, height: 1 });
    let disposed: boolean = false;
    quad.addEventListener("dispose", (): void => {
      disposed = true;
    });
    const clipped: THREE.BufferGeometry = clipSurfaceGraphicGeometry(quad, prepareSurfaceClip(cutSurfaceOutline([
      { x: 0, z: -0.5 },
      { x: 0.5, z: 0 },
      { x: 0, z: 0.5 },
      { x: -0.5, z: 0 },
    ])));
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
      const clipped: THREE.BufferGeometry = clipSurfaceGraphicGeometry(createSurfaceGraphicQuad(1, 1, { x: 0, y: 0, width: 1, height: 1 }), prepareSurfaceClip(cutSurfaceOutline(contour)));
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
    const clipped: THREE.BufferGeometry = clipSurfaceGraphicGeometry(createSurfaceGraphicQuad(1, 1, { x: 0, y: 0, width: 0.25, height: 0.25 }), prepareSurfaceClip(cutSurfaceOutline([
      { x: 0.25, z: 0.25 },
      { x: 0.5, z: 0.25 },
      { x: 0.5, z: 0.5 },
    ])));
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
    const clipped: THREE.BufferGeometry = clipSurfaceGraphicGeometry(geo, prepareSurfaceClip(tracked));
    assert.equal(clipped.getAttribute("position").count, 0);
    // Old code accessed `cell.a` 4x per triangle x cell (160 reads for 20 triangles x 2 cells).
    assert.equal(cellVertexReads, baseCells.length);
  });

  test("reuses one planar index across two keys", (): void => {
    const cells: ISurfaceOutlineCell[] = cutSurfaceOutline([
      { x: -1, z: -1 },
      { x: 1, z: -1 },
      { x: 1, z: 1 },
      { x: -1, z: 1 },
    ]);
    const clip: ISurfaceClip = prepareSurfaceClip(cells);
    const tree = clip.tree;
    const first: THREE.BufferGeometry = clipSurfaceGraphicGeometry(
      createSurfaceGraphicQuad(2, 2, { x: 0, y: 0, width: 2, height: 2 }),
      clip,
    );
    const second: THREE.BufferGeometry = clipSurfaceGraphicGeometry(
      createSurfaceGraphicQuad(2, 2, { x: -0.25, y: 0, width: 1, height: 1 }),
      clip,
    );
    assert.equal(clip.tree, tree);
    const firstFresh: THREE.BufferGeometry = clipSurfaceGraphicGeometry(
      createSurfaceGraphicQuad(2, 2, { x: 0, y: 0, width: 2, height: 2 }),
      prepareSurfaceClip(cells),
    );
    const secondFresh: THREE.BufferGeometry = clipSurfaceGraphicGeometry(
      createSurfaceGraphicQuad(2, 2, { x: -0.25, y: 0, width: 1, height: 1 }),
      prepareSurfaceClip(cells),
    );
    assert.deepEqual(
      Array.from(first.getAttribute("position").array),
      Array.from(firstFresh.getAttribute("position").array),
    );
    assert.deepEqual(
      Array.from(second.getAttribute("position").array),
      Array.from(secondFresh.getAttribute("position").array),
    );
  });
});
