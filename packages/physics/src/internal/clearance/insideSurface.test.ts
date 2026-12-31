import assert from "node:assert/strict";
import { test } from "vitest";

import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";
import { buildSurfaceTree } from "./buildSurfaceTree";
import { insideSurface } from "./insideSurface";

test("a ray through a shared diagonal counts the box once at every scale and winding", (): void => {
  for (const scale of [2 ** -600, 2 ** -220, 1 / 1024, 1, 1024, 2 ** 540]) {
    const shell: number[] = [];
    for (let axis: number = 0; axis < 3; ++axis)
      for (const side of [-scale, scale]) {
        function point(u: number, v: number): number[] {
          const p: number[] = [side, u, v];
          return [...p.slice(axis), ...p.slice(0, axis)];
        }
        const a: number[] = point(-scale, -scale);
        const b: number[] = point(scale, -scale);
        const c: number[] = point(scale, scale);
        const d: number[] = point(-scale, scale);
        if (side > 0) shell.push(...a, ...b, ...c, ...a, ...c, ...d);
        else shell.push(...a, ...c, ...b, ...a, ...d, ...c);
      }
    const reversed: number[] = [];
    for (let i: number = shell.length - 3; i >= 0; i -= 3)
      reversed.push(shell[i]!, shell[i + 1]!, shell[i + 2]!);
    for (const vertices of [shell, reversed]) {
      const tree: Float64Array = buildSurfaceTree(Float64Array.from(vertices));
      const samples: number[] = [-2 * scale, -scale, -scale / 2, 0, scale / 2, scale, 2 * scale];
      function within(v: number): boolean {
        return -scale <= v && v < scale;
      }
      for (const x of samples)
        for (const y of samples)
          for (const z of samples)
            assert.equal(insideSurface(tree, x, y, z), within(x) && within(y) && within(z));
    }
  }
});

test("a face on one side of the ray reads each height once and never reads its depth", (): void => {
  const a: number[] = [-1, -1, -1];
  const b: number[] = [1, -1, -1];
  const c: number[] = [0, -1, 1];
  const d: number[] = [0, 1, 0];
  const tree: Float64Array = buildSurfaceTree(Float64Array.of(
    ...a, ...b, ...c, ...a, ...d, ...b, ...b, ...d, ...c, ...c, ...d, ...a,
  ));
  const first: number = SURFACE_TREE_HEADER + 8 * tree[0]!;
  let heights: number = 0;
  let depths: number = 0;
  let crossings: number = 0;
  const counted: Float64Array = new Proxy(tree, {
    get(target, key): unknown {
      const index: number = typeof key === "string" ? Number(key) - first : -1;
      if (index >= 0 && index < 9) {
        if (index % 3 === 1) ++heights;
        if (index % 3 === 2) ++depths;
      } else if (index >= 9 && index % 3 === 2) ++crossings;
      return Reflect.get(target, key, target);
    },
  });
  assert.equal(insideSurface(counted, 0, 0, 0), true);
  assert.ok(crossings > 0);
  assert.equal(depths, 0);
  assert.equal(heights, 3);
});
