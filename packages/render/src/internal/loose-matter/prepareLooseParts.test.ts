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

  test("bends a part with the matter below it, and shows it straight again without points", (): void => {
    const { object, flag } = drawnFlag();
    const print: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshStandardMaterial());
    print.position.set(0.5, 0.5, 0.125);
    object.add(print);
    const straight: THREE.BufferGeometry = print.geometry;
    const loose = { ...FLAG, carries: [{ part: "print", points: [{ index: 0, weight: 1 }], bends: true }] } as IAutoMovieRigLoose;
    const matter: ILooseParts = prepareLooseParts({ object, parts: new Map([["flag", flag], ["print", print]]) }, rigOf(loose), new THREE.Matrix4());
    // At rest nothing moves.
    matter.write({ loose: [Float32Array.from(loose.type === "sheet" ? loose.rest : [])], cells: [null] });
    assert.deepEqual([0, 1, 2, 3].map((vertex) => row(print, "position", vertex)), [[-0.25, 0.25, 0], [0.25, 0.25, 0], [-0.25, -0.25, 0], [0.25, -0.25, 0]]);
    // A quarter turn about x and a stretch along x to twice the width. The print stands off by 0.125 along the normal, now -y.
    matter.write({ loose: [Float32Array.of(0, 0, 0, 2, 0, 0, 2, 0, 1, 0, 0, 1)], cells: [null] });
    assert.deepEqual([0, 1, 2, 3].map((vertex) => row(print, "position", vertex)),
      [[0.5, -0.125, 0.75], [1.5, -0.125, 0.75], [0.5, -0.125, 0.25], [1.5, -0.125, 0.25]].map(([x, y, z]) => [x! - 0.5, y! - 0.5, z! - 0.125]));
    assert.deepEqual(row(print, "normal", 0), [0, -1, 0]);

    matter.write({ loose: [new Float32Array(0)], cells: [null] });
    assert.equal(print.geometry, straight);
  });

  test("bends a part along a cord by the direction of the cord", (): void => {
    const object: THREE.Group = new THREE.Group();
    const tape: THREE.Mesh = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([0.5, 0, 0.1, 1.5, 0, 0.1], 3)), new THREE.MeshStandardMaterial());
    object.add(tape);
    const rope = {
      type: "cord", id: "rope", rest: Float64Array.of(0, 0, 0, 1, 0, 0, 2, 0, 0), radius: 0.1, closed: false,
      carries: [{ part: "tape", points: [{ index: 0, weight: 1 }], bends: true }],
    } as unknown as IAutoMovieRigLoose;
    const parts: ILooseParts = prepareLooseParts({ object, parts: new Map([["tape", tape]]) }, rigOf(rope), new THREE.Matrix4());
    // The whole cord turns from x to z, so what stood on its side towards z stands towards -x.
    parts.write({ loose: [Float32Array.of(0, 0, 0, 0, 0, 1, 0, 0, 2)], cells: [null] });
    assert.deepEqual([0, 1].map((vertex) => row(tape, "position", vertex)), [[-0.1, 0, 0.5], [-0.1, 0, 1.5]]);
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

  test("draws a flat cord with its thickness and width turned by flat.out and root", (): void => {
    const object: THREE.Group = new THREE.Group();
    const strap = {
      type: "cord",
      id: "strap",
      rest: Float64Array.of(0, 0, 0, 0, 1, 0, 0, 2, 0),
      radius: 0.03,
      closed: false,
      bend: 1,
      flat: {
        out: Float64Array.of(0, 0, 1, 0, 0, 1),
        thickness: 0.02,
        bend: 81,
      },
    } as unknown as IAutoMovieRigLoose;
    const parts: ILooseParts = prepareLooseParts({ object, parts: new Map() }, rigOf(strap), new THREE.Matrix4());
    parts.write({ loose: [Float32Array.of(0, 0, 0, 0, 1, 0, 0, 2, 0)], cells: [null] });
    const drawn: THREE.Mesh = matterOf(object, "strap");
    const positions = drawn.geometry.getAttribute("position");
    let maxX: number = 0;
    let maxZ: number = 0;
    for (let v: number = 0; v < positions.count; ++v) {
      maxX = Math.max(maxX, Math.abs(positions.getX(v)));
      maxZ = Math.max(maxZ, Math.abs(positions.getZ(v)));
    }
    // halfThickness = 0.01 along flat.out (+Z), halfWidth = radius^2 / halfThickness = 0.09 along X.
    assert.ok(Math.abs(maxZ - 0.01) < 1e-5, `${maxZ}`);
    assert.ok(Math.abs(maxX - 0.09) < 1e-5, `${maxX}`);
    assert.equal(readBoundCollisionCapsules(drawn)!.radius, 0.01);
  });

  test("groups triangles by material when loose matter stands for several parts with distinct materials", (): void => {
    const object: THREE.Group = new THREE.Group();
    const red: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ color: 0xff0000 });
    const blue: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ color: 0x0000ff });
    const left: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1), red);
    left.position.set(0.25, 0.5, 0);
    const right: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1), blue);
    right.position.set(0.75, 0.5, 0);
    object.add(left, right);
    const loose = { ...FLAG, parts: ["left", "right"] } as IAutoMovieRigLoose;
    const parts: ILooseParts = prepareLooseParts(
      { object, parts: new Map([["left", left], ["right", right]]) },
      rigOf(loose),
      new THREE.Matrix4(),
    );
    parts.write({ loose: [Float32Array.of(0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0)], cells: [null] });
    const cloth: THREE.Mesh = matterOf(object, "flag");
    assert.ok(Array.isArray(cloth.material));
    assert.deepEqual(cloth.material, [red, blue]);
    assert.equal(cloth.geometry.groups.length, 2);
    assert.equal(
      cloth.geometry.groups.reduce((sum, group): number => sum + group.count, 0),
      cloth.geometry.index!.count,
    );
    // Changing one part's material updates the grouped loose mesh too.
    const green: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ color: 0x00ff00 });
    right.material = green;
    parts.write({ loose: [Float32Array.of(0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0)], cells: [null] });
    assert.deepEqual(cloth.material, [red, green]);
  });
});
