import type { IAutoMovieRigSolidCylinder, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRoundForm } from "./IRoundForm";
import { encloseCylinder } from "./encloseCylinder";
import { readRoundForm } from "./readRoundForm";

test("a form is prepared once for each count of sides and closes its prism with outward faces", (): void => {
  const forms: Map<number, IRoundForm> = new Map();
  for (const sides of [4, 7, 16]) {
    const form: IRoundForm = readRoundForm(sides, forms);
    assert.equal(readRoundForm(sides, forms), form);
    assert.equal(form.edges.length, 2 * sides);
    assert.equal(form.loops.length, sides + 2);
    assert.equal(form.normals.length, sides + 2);
    // Corner 2s is at the lower end and corner 2s + 1 at the upper end of the edge s.
    const corner = (i: number): IAutoMovieVector3 => {
      const side: number = Math.floor(i / 2);
      return { x: form.edges[2 * side]!, y: i % 2 === 0 ? -1 : 1, z: form.edges[2 * side + 1]! };
    };
    const walked: Set<string> = new Set();
    for (const [face, loop] of form.loops.entries()) {
      // The area vector of a face, by Newell's sum, points the way of its normal.
      const area: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 };
      for (const [i, from] of loop.entries()) {
        const to: number = loop[(i + 1) % loop.length]!;
        const [a, b] = [corner(from), corner(to)];
        area.x += a.y * b.z - a.z * b.y;
        area.y += a.z * b.x - a.x * b.z;
        area.z += a.x * b.y - a.y * b.x;
        assert.ok(!walked.has(`${from},${to}`), `edge ${from} to ${to} walked twice`);
        walked.add(`${from},${to}`);
      }
      const normal: IAutoMovieVector3 = form.normals[face]!;
      const along: number = area.x * normal.x + area.y * normal.y + area.z * normal.z;
      const size: number = Math.hypot(area.x, area.y, area.z);
      assert.ok(size > 0 && Math.abs(along - size) <= 1e-12 * size, `face ${face} of ${sides}`);
    }
    // A closed surface walks every edge once each way.
    for (const edge of walked) assert.ok(walked.has(edge.split(",").reverse().join(",")), edge);
  }
  assert.deepEqual([...forms.keys()], [4, 7, 16]);
});

test("prisms that share their forms are those that prepare their own", (): void => {
  const forms: Map<number, IRoundForm> = new Map();
  const cylinders: readonly IAutoMovieRigSolidCylinder[] = [0, 0.25, 3].map((radius): IAutoMovieRigSolidCylinder => ({
    kind: "cylinder",
    id: "cylinder",
    material: "steel",
    transform: { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } },
    radius,
    halfLength: 0.5,
  }));
  for (const cylinder of cylinders)
    assert.deepEqual(encloseCylinder(cylinder, 16, forms), encloseCylinder(cylinder, 16));
  assert.equal(forms.size, 1);
});
