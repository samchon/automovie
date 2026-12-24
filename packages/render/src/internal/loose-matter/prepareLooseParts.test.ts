import assert from "node:assert/strict";
import type { IAutoMovieResolvedRig, IAutoMovieRigLoose, IAutoMovieStagedLoose } from "@automovie/interface";
import * as THREE from "three";
import { describe, test } from "vitest";

import { readBoundCollisionCapsules } from "../collision-inspection/readBoundCollisionCapsules";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import type { ILooseParts } from "./ILooseParts";
import { prepareLooseParts } from "./prepareLooseParts";

/** A square sheet of two triangles between x and y of 0 and 1. */
const FLAG = {
  type: "sheet", id: "flag", rest: Float64Array.of(0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0), triangles: Uint32Array.of(0, 1, 2, 0, 2, 3), thickness: 0.02,
} as unknown as IAutoMovieRigLoose;

function rigOf(...loose: readonly IAutoMovieRigLoose[]): IAutoMovieResolvedRig {
  return { rig: { loose } } as unknown as IAutoMovieResolvedRig;
}

/** A flag drawn as one flat rectangle over the sheet, whose texture runs from 0 to 1 along x and y. */
function drawnFlag(): { readonly object: THREE.Group; readonly flag: THREE.Mesh<THREE.PlaneGeometry> } {
  const object: THREE.Group = new THREE.Group();
  const flag: THREE.Mesh<THREE.PlaneGeometry> = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial());
  flag.position.set(0.5, 0.5, 0);
  flag.castShadow = true;
  object.add(flag);
  return { object, flag };
}

function matterOf(object: THREE.Object3D, name: string): THREE.Mesh {
  return object.children.find((child): boolean => child.name === `${name}#loose`) as THREE.Mesh;
}

function row(mesh: THREE.Mesh, name: string, vertex: number): readonly number[] {
  const attribute = mesh.geometry.getAttribute(name);
  return Array.from({ length: attribute.itemSize }, (_, i): number => Math.round(attribute.getComponent(vertex, i) * 1e4) / 1e4 + 0);
}

describe("prepareLooseParts", (): void => {
  test("draws a sheet by its points with the paint of its part, and shows the part again without points", (): void => {
    const { object, flag } = drawnFlag();
    const parts: ILooseParts = prepareLooseParts({ object, parts: new Map([["flag", flag]]) }, rigOf(FLAG), new THREE.Matrix4());
    object.position.set(5, 0, 0);
    // The far edge hangs down by a quarter turn. The points are of the world, and the object stands at x = 5.
    parts.write({ loose: [Float32Array.of(5, 0, 0, 6, 0, 0, 6, 0, 1, 5, 0, 1)], cells: [null] });
    const cloth: THREE.Mesh = matterOf(object, "flag");
    assert.deepEqual([flag.visible, cloth.visible, cloth.castShadow, cloth.material === flag.material], [false, true, true, true]);
    assert.deepEqual([0, 1, 2, 3].map((vertex) => row(cloth, "position", vertex)), [[0, 0.01, 0], [1, 0.01, 0], [1, 0.01, 1], [0, 0.01, 1]].map(([x, y, z]) => [x, -y!, z]));
    assert.deepEqual([0, 1, 2, 3, 6].map((vertex) => row(cloth, "uv", vertex)), [[0, 0], [1, 0], [1, 1], [0, 1], [1, 1]]);
    assert.deepEqual(readDrawFaults(cloth), []);

    parts.write({ loose: [new Float32Array(0)], cells: [null] });
    assert.deepEqual([flag.visible, cloth.visible], [true, false]);
  });

  test("keeps the texture of the points of a cut that was prepared, and names one that was not", (): void => {
    const { object, flag } = drawnFlag();
    const parts: ILooseParts = prepareLooseParts({ object, parts: new Map([["flag", flag]]) }, rigOf(FLAG), new THREE.Matrix4());
    // The sheet parts along its diagonal, and the points of the second triangle are counted anew.
    const cells: Uint32Array = Uint32Array.of(0, 1, 2, 3, 4, 5);
    const points: Float32Array = Float32Array.of(0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0, 1, 1);
    parts.write({ loose: [points], cells: [cells] });
    assert.deepEqual(readDrawFaults(matterOf(object, "flag")).map(({ code, category }) => [code, category]), [["loose-cut-unknown", "warning"]]);

    parts.learn([{ part: 0, interval: { start: 1, end: 2 }, points: 6, cells, from: {
      points: Uint32Array.of(0, 0, 0, 1, 1, 1, 2, 2, 2, 0, 0, 0, 2, 2, 2, 0, 2, 3), weights: Float64Array.of(1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1),
    } } as unknown as IAutoMovieStagedLoose]);
    parts.write({ loose: [Float64Array.from(FLAG.type === "sheet" ? FLAG.rest : []) as unknown as Float32Array], cells: [null] });
    parts.write({ loose: [points], cells: [cells] });
    const cloth: THREE.Mesh = matterOf(object, "flag");
    assert.deepEqual(readDrawFaults(cloth), []);
    assert.deepEqual([3, 4, 5].map((vertex) => row(cloth, "uv", vertex)), [[0, 0], [1, 1], [0, 1]]);
  });

  test("hides every part that the matter is, and lets a part on it follow its points", (): void => {
    const { object, flag } = drawnFlag();
    const hem: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.1), flag.material);
    const badge: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), new THREE.MeshStandardMaterial());
    badge.position.set(1, 0, 0.25);
    object.add(hem, badge);
    const loose = { ...FLAG, parts: ["flag", "hem"], carries: [{ part: "badge", points: [{ index: 1, weight: 1 }] }] } as IAutoMovieRigLoose;
    const matter: ILooseParts = prepareLooseParts({ object, parts: new Map([["flag", flag], ["hem", hem], ["badge", badge]]) }, rigOf(loose), new THREE.Matrix4());
    // A quarter turn about x takes y to z and z to -y.
    matter.write({ loose: [Float32Array.of(0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1)], cells: [null] });
    assert.deepEqual([flag.visible, hem.visible, badge.visible], [false, false, true]);
    // The points are 32-bit, and the attitude is fitted to them.
    for (const [i, value] of [1, -0.25, 0].entries())
      assert.ok(Math.abs(badge.position.getComponent(i) - value) <= 1e-6, badge.position.toArray().join(" "));
    assert.ok(Math.abs(badge.quaternion.x - Math.SQRT1_2) <= 1e-6, badge.quaternion.toArray().join(" "));

    matter.write({ loose: [new Float32Array(0)], cells: [null] });
    assert.deepEqual([flag.visible, hem.visible, badge.position.toArray()], [true, true, [1, 0, 0.25]]);
  });

  test("states the solids of a cord for the checks, by its cells and its radius", (): void => {
    const object: THREE.Group = new THREE.Group();
    const rope = {
      type: "cord", id: "rope", rest: Float64Array.of(0, 0, 0, 1, 0, 0, 1, 1, 0), radius: 0.1, closed: true,
    } as unknown as IAutoMovieRigLoose;
    const parts: ILooseParts = prepareLooseParts({ object, parts: new Map() }, rigOf(rope), new THREE.Matrix4());
    parts.write({ loose: [Float32Array.of(0, 0, 0, 1, 0, 0, 1, 2, 0)], cells: [null] });
    const solids = readBoundCollisionCapsules(matterOf(object, "rope"))!;
    assert.deepEqual([Array.from(solids.points), solids.segments, solids.radius], [[0, 0, 0, 1, 0, 0, 1, 2, 0], [0, 1, 1, 2, 2, 0], 0.1]);
    parts.write({ loose: [Float32Array.of(0, 0, 0, 1, 0, 0, 1, 2, 0)], cells: [Uint32Array.of(1, 2)] });
    assert.deepEqual(Array.from(readBoundCollisionCapsules(matterOf(object, "rope"))!.segments!), [1, 2]);
  });

  test("draws matter without a part in the model, leaves loose joints alone, and starts anew when it is bound again", (): void => {
    const { object, flag } = drawnFlag();
    const joints = { type: "joints", id: "tail", joints: ["tail"] } as const;
    const rope = { ...FLAG, id: "banner" } as IAutoMovieRigLoose;
    const target = { object, parts: new Map([["flag", flag]]) };
    const sample = { loose: [new Float32Array(0), Float32Array.from([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), Float32Array.from([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0])], cells: [null, null, null] };
    const released: string[] = [];
    prepareLooseParts(target, rigOf(joints, rope, FLAG), new THREE.Matrix4(), (): void => void released.push("one")).write(sample);
    assert.deepEqual(object.children.map(({ name, visible }) => [name, visible]), [["", false], ["banner#loose", true], ["flag#loose", true]]);
    assert.deepEqual(readDrawFaults(matterOf(object, "banner").material as THREE.Material).map(({ code }) => code), ["material-missing"]);
    // Two geometries and the plain material.
    assert.equal(released.length, 3);

    prepareLooseParts(target, rigOf(FLAG), new THREE.Matrix4());
    assert.deepEqual(object.children.map(({ name, visible }) => [name, visible]), [["", true], ["flag#loose", false]]);
  });
});
