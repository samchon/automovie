import type { IAutoMovieMaterial, IAutoMovieModel, IAutoMovieModelFit } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";
import * as THREE from "three";

import { readCollisionAssemblyContacts } from "../collision-inspection/readCollisionAssemblyContacts";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { createCollisionPrismGeometry } from "../test/render/createCollisionPrismGeometry";
import type { IModelAssembly } from "./IModelAssembly";
import { bindModelAssembly } from "./bindModelAssembly";

/**
 * What is told of unit cubes in a row, each narrower than the last, by their places in
 * units of `scale`. The second cube is of a material of the given `opacity`.
 */
function told(
  places: readonly number[],
  scale: number,
  fits?: readonly IAutoMovieModelFit[],
  { opacity = 1, outputs = [] }: { opacity?: number; outputs?: IAutoMovieModel["outputs"] } = {},
): string[] {
  const group: THREE.Group = new THREE.Group();
  const parts: Map<string, THREE.Object3D> = new Map();
  for (const [index, x] of places.entries()) {
    const part: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(
      scale, scale * (1 - 0.2 * index), scale * (1 - 0.2 * index),
    ));
    part.position.x = x * scale;
    group.add(part);
    parts.set(`cube-${index}`, part);
  }
  bindModelAssembly({
    id: "row",
    parts: places.map((_, index) => ({
      id: `cube-${index}`,
      name: null,
      material: index === 1 ? "second" : null,
      geometry: { type: "primitive", shape: { type: "box", width: scale, height: scale, depth: scale } },
      transform: null,
      attachedBone: null,
    })),
    materials: [{ id: "second", opacity } as IAutoMovieMaterial],
    ...(fits && { fits }),
    outputs,
  }, group, parts);
  return readDrawFaults(group).map(({ code, message }) => `${code}: ${message}`);
}

test("an overlap that no fit states is told at every size, and a shared face is not", (): void => {
  for (const scale of [0.001, 1, 100]) {
    assert.deepEqual(told([0, 1, 2], scale), [], `faces at ${scale}`);
    const [one, ...none] = told([0, 0.95, 5], scale);
    assert.match(one!, /^parts-overlap: The parts "cube-0" and "cube-1" of the model "row"/);
    assert.doesNotMatch(one!, /pairs of its parts/);
    assert.deepEqual(none, []);
    assert.match(told([0, 0.95, 1.9], scale)[0]!, /2 pairs of its parts do so/);
  }
});

test("a fit admits the depth it states between the parts it names", (): void => {
  const row: readonly number[] = [0, 0.95];
  const parts: readonly string[] = ["cube-0", "cube-1"];
  assert.deepEqual(told(row, 1, [{ parts, depth: 0.06 }]), []);
  assert.equal(told(row, 1, [{ parts, depth: 0.04 }]).length, 1);
  assert.equal(told(row, 1, [{ parts: ["cube-0", "cube-2"], depth: 0.06 }]).length, 1);
  // The deepest of several statements holds.
  assert.deepEqual(told(row, 1, [{ parts, depth: 0.06 }, { parts, depth: 0.01 }]), []);
});

test("a fit without a depth joins the parts it names and no other", (): void => {
  const fits: readonly IAutoMovieModelFit[] = [{ parts: ["cube-0", "cube-1"] }];
  assert.deepEqual(told([0, 0.4], 1, fits), []);
  const [one, ...none] = told([0, 0.4, 1.3], 1, fits);
  assert.match(one!, /The parts "cube-1" and "cube-2"/);
  assert.deepEqual(none, []);
});

test("another copy takes the contacts and the overlaps of the first without comparing its parts", (): void => {
  const model = { id: "pair", parts: [], materials: [], outputs: [] };
  const copy = (apart: number): { group: THREE.Group; parts: Map<string, THREE.Object3D> } => {
    const group: THREE.Group = new THREE.Group();
    const parts: Map<string, THREE.Object3D> = new Map(
      ["left", "right"].map((id, at) => {
        const part: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry());
        part.position.x = at * apart;
        group.add(part);
        return [id, part];
      }),
    );
    return { group, parts };
  };
  const first = copy(0.95);
  const assembly: IModelAssembly = bindModelAssembly(model, first.group, first.parts);
  assert.deepEqual([...assembly.contacts[0]!].sort(), ["left", "right"]);
  assert.equal(assembly.overlaps.length, 1);
  // Parts that stand apart would show a comparison by an empty set.
  const second = copy(5);
  assert.equal(bindModelAssembly(model, second.group, second.parts, assembly), assembly);
  assert.deepEqual(
    [...readCollisionAssemblyContacts(second.group)!],
    [[...second.parts.values()].map(({ uuid }) => uuid).sort().join("|")],
  );
  assert.deepEqual(readDrawFaults(second.group).map(({ code }) => code), ["parts-overlap"]);
});

test("parts that fill the same room are told although no edge of one goes into the other", (): void => {
  const codes = (
    first: THREE.BufferGeometry,
    second: THREE.BufferGeometry,
    x: number = 0,
    away: number = 0,
  ): string[] => {
    const group: THREE.Group = new THREE.Group();
    const parts: Map<string, THREE.Object3D> = new Map();
    for (const [id, geometry, at] of [["left", first, 0], ["right", second, x]] as const) {
      const part: THREE.Mesh = new THREE.Mesh(geometry);
      part.position.x = away + at;
      group.add(part);
      parts.set(id, part);
    }
    const { contacts } = bindModelAssembly({ id: "pair", parts: [], materials: [], outputs: [] }, group, parts);
    // A pair that touches as built stays exempt from later checks, however deep it is told to lie.
    assert.equal(contacts.length, x > 2 ? 0 : 1);
    return readDrawFaults(group).map(({ code }) => code);
  };
  const bar = createCollisionPrismGeometry;
  const around: THREE.BufferGeometry = new THREE.BoxGeometry(2, 1, 1).translate(1, 0.5, 0.5);
  for (const [first, second, x] of [
    [around, around.clone(), 0],
    [bar(0, 2), bar(0, 2), 0],
    [bar(0, 2), bar(0, 2), 1],
    [around, bar(0, 2), 0],
  ] as const)
    assert.deepEqual(codes(first, second, x), ["parts-overlap"]);
  for (const [first, second, x] of [
    [bar(0, 2), bar(0, 2, "above"), 0],
    [bar(0, 2), bar(0, 2), 2],
    [bar(0, 2), bar(0, 2), 2.5],
    // A sheet holds no room, so it only touches the box on which it lies.
    [around, new THREE.PlaneGeometry(1, 1).translate(1, 0.5, 1), 0],
  ] as const)
    assert.deepEqual(codes(first, second, x), []);
  // Ten thousand kilometres away the numbers are too coarse to tell a touch from a room beyond the
  // tolerance, and still tell one of decimetres.
  assert.deepEqual(codes(bar(0, 2), bar(0, 2, "above"), 0, 1e7), ["parts-undecided"]);
  assert.deepEqual(codes(bar(0, 2), bar(0, 2), 0, 1e7), ["parts-overlap"]);
});

test("a part that nobody sees overlaps nothing", (): void => {
  const row: readonly number[] = [0, 0.95];
  assert.deepEqual(told(row, 1, undefined, { opacity: 0 }), []);
  assert.equal(told(row, 1, undefined, { opacity: 0.1 }).length, 1);
});
