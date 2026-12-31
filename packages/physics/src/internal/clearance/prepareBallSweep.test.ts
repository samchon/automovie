import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRigSolid, IAutoMovieRigSolidMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsBallSweep } from "../../services/AutoMoviePhysicsBallSweep";
import { AutoMoviePhysicsClearance } from "../../services/AutoMoviePhysicsClearance";
import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";

const SLACK: number = 1 / 512;

test.each([
  ["terrain", terrain, [8, 24, 72]],
  ["room", room, [3, 9, 29]],
  ["furniture", furniture, [3, 9, 29]],
] as const)("limits tree visits and face projections past the slack for %s", (name, build, sizes) => {
  for (const size of sizes) {
    const { solid, top } = build(size);
    for (const ball of [SLACK, 0.1 + SLACK]) {
      const sweep = count(solid, ball);
      for (const slacks of [2, 10, 100, 4000]) {
        const reach: number = (slacks * SLACK) / 2;
        for (const gap of [2, 10, 1000]) {
          const y: number = top + ball + gap * SLACK;
          for (const z of [0, reach / 8]) {
            const line = { from: { x: -reach, y, z: -z }, to: { x: reach, y, z } };
            const read = sweep(line, false);
            const control = sweep(line, true);
            assert.deepEqual(read.result, { type: "clear" });
            assert.deepEqual(control.result, read.result);
            const row: string = JSON.stringify({ name, size, ball, slacks, gap, z, read, control });
            assert.equal(read.wide, 0, row);
            assert.equal(read.faces, 0, row);
            if (slacks === 4000 && gap === 10) {
              assert.ok(control.nodes > slacks / gap, row);
              assert.ok(read.nodes + read.faces < control.nodes, row);
            }
            assert.ok(read.nodes + read.faces <= (slacks < 10 ? 2 : 1) * (control.nodes + control.faces), row);
          }
        }
      }
    }
  }
});

test("the observer counts a projected face when the probe cuts the floor", () => {
  const { solid, top } = room(9);
  const from = { x: 0, y: top, z: 0 };
  const cut = count(solid, SLACK)({ from, to: from }, false);
  assert.deepEqual(cut.result, { type: "initial-overlap", obstacle: solid.id });
  assert.ok(cut.nodes > 0 && cut.faces > 0);
});

test("a rejected mesh bounds the gap without claiming a witness across contact and undo", () => {
  const radius: number = 0.125;
  for (const cells of [3, 9]) {
    const { solid, top } = room(cells);
    const probe: IAutoMovieRigSolid = {
      id: "ball", kind: "sphere", material: "ball", radius, transform: solid.transform,
    };
    const bodies = AutoMoviePhysicsClearancePreparing.prepare({
      links: [probe, solid].map((one) => ({ parent: -1, line: null, solids: [one] })),
    });
    assert.ok(bodies.success);
    const pairs = [
      { type: "apart" as const, a: 0, b: 1, gap: 0 },
      { type: "apart" as const, a: 1, b: 0, gap: 0 },
    ];
    const props = { bodies: bodies.value, pairs };
    const read = AutoMoviePhysicsClearance.prepare(props);
    for (const shift of [0, 1073741824]) {
      const places = Float64Array.of(shift, 0, shift, 0, 0, 0, 1, shift, 0, shift, 0, 0, 0, 1);
      const tick: number = 2 * Number.EPSILON;
      for (const gap of [0.5, SLACK + tick, SLACK, SLACK - tick, 0, -tick, 0.5]) {
        places[1] = top + radius + gap;
        const result = read(places, SLACK);
        assert.ok(result.success);
        assert.deepEqual(result, AutoMoviePhysicsClearanceReading.read({ ...props, places, near: SLACK }));
        for (const row of result.value) {
          assert.ok(row.near <= gap && gap <= row.far);
          if (gap >= SLACK) {
            assert.equal(row.exact, false);
            assert.equal(row.far, Infinity);
            assert.equal(row.distance, row.near);
            assert.ok(row.near >= SLACK);
            if (gap === 0.5) assert.ok(row.near > 0.25);
          } else {
            assert.equal(row.exact, true);
            assert.equal(row.distance, gap);
          }
        }
      }
    }
  }
});

test("a skipped triangle can be closer than a projected triangle outside the cutoff", () => {
  // The first face's box contains the origin, but its plane is x + y + z = 2.
  // The second face lies 1/4 m above the centre and its box rejects it.
  const solid = mesh([-2, 2, 2, 2, -2, 2, 2, 2, -2, -2, 0.25, -2, 2, 0.25, -2, 0, 0.25, 2],
    [0, 1, 2, 3, 4, 5], false);
  const probe: IAutoMovieRigSolid = {
    id: "ball", kind: "sphere", material: "ball", radius: 0.125, transform: solid.transform,
  };
  const bodies = AutoMoviePhysicsClearancePreparing.prepare({
    links: [[probe], [solid], [solid, { ...solid, id: "copy" }]].map((solids) => ({
      parent: -1, line: null, solids,
    })),
  });
  assert.ok(bodies.success);
  const read = AutoMoviePhysicsClearance.prepare({
    bodies: bodies.value, pairs: [1, 2].map((b) => ({ type: "apart", a: 0, b, gap: 0 })),
  });
  const places = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
  const result = read(places, SLACK);
  assert.ok(result.success);
  const lower: number = result.value[0]!.near;
  assert.ok(lower > SLACK && lower <= 0.125);
  assert.equal(result.value[1]!.near, SLACK);
  assert.equal(read(places).value[0]!.distance, 0.125);
});

/** Sweep a ball past one mesh and count what its readings take from the packed tree. */
function count(solid: IAutoMovieRigSolidMesh, radius: number) {
  const probe: IAutoMovieRigSolid = {
    id: "probe", kind: "sphere", material: "probe", radius, transform: solid.transform,
  };
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [probe, solid].map((one) => ({ parent: -1, line: null, solids: [one] })),
  });
  assert.ok(prepared.success);
  const tree: Float64Array = prepared.value.trees[1]![0]!;
  const corners: number = SURFACE_TREE_HEADER + 8 * tree[0]!;
  let nodes: number = 0;
  let faces: number = 0;
  let last: number = -1;
  const counted: Float64Array = new Proxy(tree, {
    get(target, key) {
      if (typeof key === "string") {
        const at: number = Number(key);
        const node: number = (at - SURFACE_TREE_HEADER) % 8;
        // Both the distance bound and the containment ray read the greatest x once per box.
        if (at >= SURFACE_TREE_HEADER && at < corners && node === 3) ++nodes;
        // Only a measured triangle has its corners read one after another. Its box test reads by the axis.
        if (at >= corners && (at - corners) % 9 === 1 && last === at - 1) ++faces;
        last = at;
      }
      const value: unknown = Reflect.get(target, key, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
  const read = AutoMoviePhysicsClearance.prepare({
    bodies: { ...prepared.value, trees: [prepared.value.trees[0]!, [counted]] },
    pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }],
  });
  return (line: Omit<AutoMoviePhysicsBallSweep.ILine, "probe">, steps: boolean) => {
    let wide: number = 0;
    let kept: ReturnType<typeof read> | undefined;
    const sweep = AutoMoviePhysicsBallSweep.prepare({
      slack: SLACK,
      distances: (places, within, selection) => {
        // The control answers a question past the slack with what it has read already.
        if (within !== SLACK && steps) return kept!;
        const beforeNodes: number = nodes;
        kept = read(places, within, selection);
        if (within === SLACK) {
          const row = kept.value[0];
          // Preserve the enclosing-ball rejection. Remove only what the
          // mesh search proved beyond the cutoff in the original control.
          if (steps && nodes > beforeNodes && row && row.far === Infinity && row.near > SLACK)
            kept = { ...kept, value: [{ ...row, distance: SLACK, near: SLACK }] };
        } else ++wide;
        return kept;
      },
      places: Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1),
      solids: [{ id: solid.id, body: 0 }],
      loose: [],
    });
    nodes = faces = 0;
    const result = sweep({ ...line, probe: { link: 0, pairOffset: 0, radius } });
    return { result, wide, nodes, faces };
  };
}

/** Twelve metres of a rippled valley floor between two banks that rise two metres. */
function terrain(cells: number): { solid: IAutoMovieRigSolidMesh; top: number } {
  const side: number = cells + 1;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let row: number = 0; row < side; ++row)
    for (let column: number = 0; column < side; ++column) {
      const x: number = (12 * column) / cells - 6;
      const z: number = (12 * row) / cells - 6;
      const at: number = row * side + column;
      const ripple: number = AutoMovieGeometryMath.sin(5 * x) * AutoMovieGeometryMath.cos(4 * z);
      positions.push(x, Math.max(0, Math.abs(z) - 2) / 2 - 0.025 * (1 + ripple), z);
      if (row < cells && column < cells) indices.push(at, at + side, at + 1, at + 1, at + side, at + side + 1);
    }
  return { solid: mesh(positions, indices, false), top: 0 };
}

/** The six walls of a room of 12 by 5 by 12 metres. */
function room(cells: number): { solid: IAutoMovieRigSolidMesh; top: number } {
  return { solid: block(cells, false, (p) => [6 * p[0]!, 2.5 * p[1]!, 6 * p[2]!]), top: -2.5 };
}

/** A closed block of 2 by 0.8 by 1 metres with rounded faces. */
function furniture(cells: number): { solid: IAutoMovieRigSolidMesh; top: number } {
  return {
    solid: block(cells, true, (p) => {
      const share: number = 0.7 + 0.3 / AutoMovieGeometryMath.hypot(p[0]!, p[1]!, p[2]!);
      return [p[0]! * share, 0.4 * p[1]! * share, 0.5 * p[2]! * share];
    }),
    top: 0.4,
  };
}

/** The faces of the cube from -1 to 1, each of the given number of cells along a side. */
function block(cells: number, closed: boolean, place: (p: readonly number[]) => readonly number[]): IAutoMovieRigSolidMesh {
  const positions: number[] = [];
  const indices: number[] = [];
  const known: Map<string, number> = new Map();
  for (let axis: number = 0; axis < 3; ++axis)
    for (const high of [0, cells])
      for (let u: number = 0; u < cells; ++u)
        for (let v: number = 0; v < cells; ++v) {
          function corner(i: number, j: number): number {
            const at: number[] = [];
            at[axis] = high;
            at[(axis + 1) % 3] = i;
            at[(axis + 2) % 3] = j;
            const key: string = at.join();
            const found: number = known.get(key) ?? positions.length / 3;
            if (!known.has(key)) {
              known.set(key, found);
              positions.push(...place(at.map((one) => (2 * one) / cells - 1)));
            }
            return found;
          }
          const a = corner(u, v), b = corner(u + 1, v);
          const c = corner(u + 1, v + 1), d = corner(u, v + 1);
          indices.push(...(high ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
        }
  return mesh(positions, indices, closed);
}

function mesh(positions: readonly number[], indices: readonly number[], closed: boolean): IAutoMovieRigSolidMesh {
  return {
    id: "mesh", kind: "mesh", material: "stone", closed,
    positions: Float64Array.from(positions), indices: Uint32Array.from(indices),
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}
