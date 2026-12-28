import assert from "node:assert/strict";
import type { IAutoMovieResolvedRig, IAutoMovieRigLoose, IAutoMovieRigLooseCord, IAutoMovieStagedLoose } from "@automovie/interface";
import * as THREE from "three";
import { describe, test, vi } from "vitest";

import { readBoundCollisionCapsules } from "../collision-inspection/readBoundCollisionCapsules";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import type { ILooseParts } from "./ILooseParts";
import { bendCarriedPart } from "./bendCarriedPart";
import { moveCarriedPart } from "./moveCarriedPart";
import { prepareDrawnParts } from "./prepareDrawnParts";
import { prepareLooseParts } from "./prepareLooseParts";

/** A square sheet of two triangles between x and y of 0 and 1. */
const FLAG: IAutoMovieRigLoose = {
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
  return object.children.find((child: THREE.Object3D): boolean => child.name === `${name}#loose`) as THREE.Mesh;
}

function row(mesh: THREE.Mesh, name: string, vertex: number): readonly number[] {
  const attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = mesh.geometry.getAttribute(name);
  return Array.from({ length: attribute.itemSize }, (_: unknown, i: number): number => Math.round(attribute.getComponent(vertex, i) * 1e4) / 1e4 + 0);
}

describe("prepareLooseParts", (): void => {
  for (const count of [8, 16])
    test(`retains a weighted attachment point through ${count} singular sheet placements`, () => {
      assert.ok(FLAG.type === "sheet");
      const root = new THREE.Group();
      const badge = new THREE.Group();
      root.add(badge);
      badge.position.set(0.75, 0, 0.25);
      const carried = moveCarriedPart(
        FLAG, root, badge, [], [{ index: 0, weight: 0.25 }, { index: 1, weight: 0.75 }],
        Float32Array.from(FLAG.rest), new THREE.Quaternion(),
      );
      const write = carried.learn([]);
      for (let x = 0; x < count; ++x) {
        // Four collinear points admit no unique fitted rotation.
        const flat = Float32Array.of(x, 2, 3, x + 2, 2, 3, x + 3, 2, 3, x + 4, 2, 3);
        assert.equal(write(flat, null), true);
        assert.ok(badge.position.distanceTo(new THREE.Vector3(x + 1.5, 2, 3.25)) <= 1e-6);
        assert.equal(write(null, null), true);
        assert.deepEqual(badge.position.toArray(), [0.75, 0, 0.25]);
      }
      carried.dispose();
    });

  test("prepares a rigid attachment only when the loose topology changes", (): void => {
    assert.ok(FLAG.type === "sheet");
    const { object, flag }: ReturnType<typeof drawnFlag> = drawnFlag();
    const badge: THREE.Group = new THREE.Group();
    badge.position.set(1, 0, 0.25);
    object.add(badge);
    let restReads: number = 0;
    const parts: ILooseParts = prepareLooseParts(
      { object, parts: new Map<string, THREE.Object3D>([["flag", flag], ["badge", badge]]) },
      rigOf({
        ...FLAG,
        carries: [{ part: "badge", points: [{
          get index(): number { ++restReads; return 1; },
          weight: 1,
        }] }],
      }),
      new THREE.Matrix4(),
    );
    const rest: Float32Array = Float32Array.from(FLAG.rest);
    const moved: Float32Array = Float32Array.of(0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1);
    const base: IAutoMovieStagedLoose = {
      part: 0, interval: { start: 0, end: 1 }, points: 4, step: 1, link: -1,
      places: rest, speeds: new Float32Array(12), error: 0, depth: null,
    };
    const unchanged: ILooseParts["write"] = parts.learn([base]);
    const initial: number = restReads;
    const cells: Uint32Array = FLAG.triangles.slice();
    let changes: number = 0;
    const explicit: ILooseParts["write"] = parts.learn([0, 1, 2].map((start: number): IAutoMovieStagedLoose => ({
      ...base, cells, interval: { start, end: start + 1 },
      get points(): number { ++changes; return 4; },
    })));
    // A later writer must not replace the first attachment or freeze its current pose.
    for (const at of [2, 0, 1]) {
      explicit({ loose: [moved], cells: [cells] }, at);
      assert.ok(Math.abs(badge.position.y + 0.25) <= 1e-6);
      assert.ok(Math.abs(badge.quaternion.x - Math.SQRT1_2) <= 1e-6);
      unchanged({ loose: [rest], cells: [null] }, 0);
      assert.ok(Math.abs(badge.position.z - 0.25) <= 1e-6);
      assert.ok(Math.abs(badge.quaternion.x) <= 1e-6);
    }
    assert.deepEqual([initial, restReads, changes], [1, 2, 1]);
  });

  test("keeps all four contributions to the paint and carried shape of a cut volume", (): void => {
    const object: THREE.Group = new THREE.Group();
    const rest: Float64Array = Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1);
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(rest, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    geometry.setIndex([0, 1, 2, 0, 1, 3, 1, 2, 3, 0, 2, 3]);
    const shell: THREE.Mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial());
    const print: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.25), shell.material);
    print.position.set(0.45, 0.45, 0.05);
    object.add(shell, print);
    const tetrahedra: Uint32Array = Uint32Array.of(0, 1, 2, 3);
    const cells: Uint32Array = tetrahedra.slice();
    const parts: ILooseParts = prepareLooseParts(
      { object, parts: new Map([["shell", shell], ["print", print]]) },
      rigOf({
        type: "volume", id: "shell", rest, tetrahedra, material: "rubber", fixed: [],
        density: 1000, stiffness: 1000, contraction: 0.25, damping: 0,
        carries: [{ part: "print", points: [{ index: 0, weight: 1 }], bends: true }],
      }),
      new THREE.Matrix4(),
    );
    const places: Float32Array = Float32Array.from(rest);
    places.fill(0.25, 9);
    parts.learn([{
      part: 0, interval: { start: 1, end: 2 }, step: 1, link: -1, points: 4, cells,
      speeds: new Float32Array(12), places, error: 0, depth: null,
      from: {
        points: Uint32Array.of(0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 0, 1, 2, 3),
        weights: Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0.25, 0.25, 0.25, 0.25),
      },
    }]);
    const drawn: THREE.Mesh = matterOf(object, "shell");
    for (const key of [cells, null, cells]) {
      parts.write({ loose: [key ? places : Float32Array.from(rest)], cells: [key] });
      assert.deepEqual(row(drawn, "uv", 3), key ? [0.5, 0.5] : [0, 1]);
      assert.deepEqual(row(print, "position", 0), [-0.125, 0.125, 0]);
      assert.deepEqual(readDrawFaults(drawn), []);
    }
  });

  test("reads both sides of a cut when a block inherits or repeats its cells", (): void => {
    assert.ok(FLAG.type === "sheet");
    for (const cells of [undefined, FLAG.triangles]) {
      const { object, flag }: ReturnType<typeof drawnFlag> = drawnFlag();
      const print: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.25), flag.material);
      print.position.set(0.45, 0.45, 0.05);
      object.add(print);
      const parts: ILooseParts = prepareLooseParts(
        { object, parts: new Map<string, THREE.Object3D>([["flag", flag], ["print", print]]) },
        rigOf({
          ...FLAG, panels: [{ from: 1, count: 1, thickness: 0.06 }],
          carries: [{ part: "print", points: [{ index: 0, weight: 1 }], bends: true }],
        }),
        new THREE.Matrix4(),
      );
      const before: Float32Array = Float32Array.from(FLAG.rest);
      const after: Float32Array = Float32Array.of(1, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0);
      const first: IAutoMovieStagedLoose = {
        part: 0, interval: { start: 0, end: 1 }, points: 4, cells, step: 1, link: -1,
        places: before, speeds: new Float32Array(12), error: 0, depth: null,
      };
      const play: ILooseParts["write"] = parts.learn([first, {
        ...first, interval: { start: 1, end: 2 }, places: after, from: {
          points: Uint32Array.of(2, 2, 2, 3, 3, 3, 0, 0, 0, 1, 1, 1),
          weights: Float64Array.of(1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0),
        },
      }]);
      const cloth: THREE.Mesh = matterOf(object, "flag");
      for (const side of ["right", "left", "right"] as const) {
        const right: boolean = side === "right";
        parts.write({ loose: [right ? after : before], cells: [cells ?? null] }, 1, side);
        const corner: number = cloth.geometry.getIndex()!.getX(1);
        assert.deepEqual(row(cloth, "uv", corner), right ? [0, 1] : [1, 0]);
        assert.deepEqual(row(cloth, "position", corner), right ? [0, 1, 0.03] : [1, 0, 0.01]);
        assert.deepEqual(row(print, "position", 0), [-0.125, 0.125, 0]);
        assert.deepEqual(readDrawFaults(cloth), []);
      }
      parts.write({ loose: [before], cells: [cells ?? null] });
      assert.deepEqual(readDrawFaults(cloth).map(({ code }: ReturnType<typeof readDrawFaults>[number]): string => code), ["loose-cut-unknown"]);
      assert.equal(print.visible, false);
      const uncut: ILooseParts["write"] = parts.learn([first]);
      for (const reader of [play, uncut, play]) {
        const cut: boolean = reader === play;
        reader({ loose: [cut ? after : before], cells: [cells ?? null] }, 1, cut ? "right" : "left");
        assert.equal(print.visible, true);
        assert.deepEqual(row(print, "position", 0), [-0.125, 0.125, 0]);
        assert.deepEqual(row(cloth, "uv", cloth.geometry.getIndex()!.getX(1)), cut ? [0, 1] : [1, 0]);
        assert.deepEqual(readDrawFaults(cloth), []);
      }
    }
  });

  test("keeps both sides of a sewn sheet together while its panels retain distinct paint", (): void => {
    assert.ok(FLAG.type === "sheet");
    const object: THREE.Group = new THREE.Group();
    const flat: Float64Array = Float64Array.of(0, 0, 1, 0, 1, 1, 4, 3, 5, 4, 4, 4);
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute([
      0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0,
    ], 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(flat.map((x: number): number => x + 1), 2));
    geometry.setAttribute("uv1", new THREE.Float32BufferAttribute(flat.map((x: number): number => x / 2), 2));
    geometry.setAttribute("color", new THREE.Float32BufferAttribute([
      1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1,
    ], 3));
    const flag: THREE.Mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial());
    object.add(flag);
    const parts: ILooseParts = prepareLooseParts(
      { object, parts: new Map([["flag", flag]]) },
      rigOf({ ...FLAG, flat, panels: [{ from: 1, count: 1, thickness: 0.06 }] }),
      new THREE.Matrix4(),
    );
    const points: Float32Array = Float32Array.from(FLAG.rest);
    parts.write({ loose: [points], cells: [null] });
    const cloth: THREE.Mesh = matterOf(object, "flag");
    const index: THREE.BufferAttribute = cloth.geometry.getIndex()!;
    assert.equal(index.count, 36);
    function corners(name: string, ...indices: number[]): readonly (readonly number[])[] {
      return indices.map((i: number): readonly number[] => row(cloth, name, index.getX(i)));
    }
    assert.deepEqual(corners("uv", 0, 3, 6, 9), [[1, 1], [5, 4], [1, 1], [5, 4]]);
    assert.deepEqual(corners("uv1", 2, 4), [[0.5, 0.5], [2.5, 2]]);
    assert.deepEqual(corners("color", 0, 3), [[1, 0, 0], [0, 0, 1]]);
    assert.deepEqual(corners("position", 0, 1, 3, 6, 9, 10), [
      [0, 0, 0.03], [1, 0, 0.01], [0, 0, 0.03],
      [0, 0, -0.03], [0, 0, -0.03], [0, 1, -0.03],
    ]);
    assert.deepEqual(corners("position", 12, 13, 14), [[0, 0, -0.03], [1, 0, -0.01], [1, 0, 0.01]]);
    const uv: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = cloth.geometry.getAttribute("uv");
    points[5] = 1;
    parts.write({ loose: [points], cells: [null] });
    assert.equal(cloth.geometry.getAttribute("uv"), uv);
    assert.deepEqual(corners("normal", 0), corners("normal", 3));
    assert.deepEqual(corners("position", 0), corners("position", 3));
    assert.deepEqual(readDrawFaults(cloth), []);
  });

  test("carries each sewn sheet panel across a cut and a seek to the previous cells", (): void => {
    assert.ok(FLAG.type === "sheet");
    const { object, flag }: ReturnType<typeof drawnFlag> = drawnFlag();
    flag.geometry.deleteAttribute("uv");
    const parts: ILooseParts = prepareLooseParts(
      { object, parts: new Map([["flag", flag]]) },
      rigOf({
        ...FLAG,
        flat: Float64Array.of(0, 0, 1, 0, 1, 1, 4, 3, 5, 4, 4, 4),
        panels: [{ from: 1, count: 1, thickness: 0.06 }],
      }),
      new THREE.Matrix4(),
    );
    const cells: Uint32Array = Uint32Array.of(0, 1, 4, 4, 1, 2, 0, 4, 3, 4, 2, 3);
    parts.learn([{ part: 0, interval: { start: 1, end: 2 }, points: 5, cells, from: {
      points: Uint32Array.of(0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 0, 2, 1),
      weights: Float64Array.of(1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0.5, 0.5, 0),
    } } as unknown as IAutoMovieStagedLoose]);
    const cloth: THREE.Mesh = matterOf(object, "flag");
    function at(name: string, i: number): readonly number[] {
      return row(cloth, name, cloth.geometry.getIndex()!.getX(i));
    }
    for (const current of [cells, null, cells]) {
      const points: Float32Array = Float32Array.from(current ? [...FLAG.rest, 0.5, 0.5, 0] : FLAG.rest);
      parts.write({ loose: [points], cells: [current] });
      assert.deepEqual(readDrawFaults(cloth), []);
      if (current) {
        assert.deepEqual(at("position", 2), [0.5, 0.5, 0.03]);
        assert.deepEqual(at("position", 7), at("position", 2));
        assert.deepEqual(at("uv", 2), [0.5, 0.5]);
        assert.deepEqual(at("uv", 7), [4.5, 3.5]);
      } else assert.deepEqual(at("uv", 3), [4, 3]);
    }
  });

  test("keeps a thinner sewn sheet facing separate when its fastened edges part", (): void => {
    assert.ok(FLAG.type === "sheet");
    const { object, flag }: ReturnType<typeof drawnFlag> = drawnFlag();
    const parts: ILooseParts = prepareLooseParts(
      { object, parts: new Map([["flag", flag]]) },
      rigOf({ ...FLAG, panels: [{ from: 1, count: 1, thickness: 0.008 }] }),
      new THREE.Matrix4(),
    );
    const cells: Uint32Array = Uint32Array.of(0, 1, 2, 3, 4, 5);
    parts.learn([{ part: 0, interval: { start: 1, end: 2 }, points: 6, cells, from: {
      points: Uint32Array.of(0, 0, 0, 1, 1, 1, 2, 2, 2, 0, 0, 0, 2, 2, 2, 3, 3, 3),
      weights: Float64Array.of(1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0),
    } } as unknown as IAutoMovieStagedLoose]);
    const cloth: THREE.Mesh = matterOf(object, "flag");
    parts.write({ loose: [Float32Array.from(FLAG.rest)], cells: [null] });
    assert.deepEqual(row(cloth, "position", 0), [0, 0, 0.01]);
    assert.deepEqual(row(cloth, "position", 3), [0, 1, 0.004]);
    const apart: Float32Array = Float32Array.of(0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0);
    parts.write({ loose: [apart], cells: [cells] });
    assert.equal(cloth.geometry.getIndex()!.count, 48);
    assert.deepEqual(row(cloth, "position", 0), [0, 0, 0.01]);
    assert.deepEqual(row(cloth, "position", 3), [0, 0, 0.004]);
    assert.deepEqual(row(cloth, "position", 9), [0, 0, -0.004]);
    assert.deepEqual(readDrawFaults(cloth), []);
  });

  test("draws a sheet by its points with the paint of its part, and shows the part again without points", (): void => {
    const { object, flag }: ReturnType<typeof drawnFlag> = drawnFlag();
    const parts: ILooseParts = prepareLooseParts({ object, parts: new Map([["flag", flag]]) }, rigOf(FLAG), new THREE.Matrix4());
    object.position.set(5, 0, 0);
    // The far edge hangs down by a quarter turn. The points are of the world, and the object stands at x = 5.
    parts.write({ loose: [Float32Array.of(5, 0, 0, 6, 0, 0, 6, 0, 1, 5, 0, 1)], cells: [null] });
    const cloth: THREE.Mesh = matterOf(object, "flag");
    assert.deepEqual([flag.visible, cloth.visible, cloth.castShadow, cloth.material === flag.material], [false, true, true, true]);
    assert.deepEqual([0, 1, 2, 3].map((vertex: number): readonly number[] => row(cloth, "position", vertex)), [[0, 0.01, 0], [1, 0.01, 0], [1, 0.01, 1], [0, 0.01, 1]].map(([x, y, z]: number[]): readonly number[] => [x, -y!, z]));
    assert.deepEqual([0, 1, 2, 3, 6].map((vertex: number): readonly number[] => row(cloth, "uv", vertex)), [[0, 0], [1, 0], [1, 1], [0, 1], [1, 1]]);
    assert.deepEqual(readDrawFaults(cloth), []);

    parts.write({ loose: [new Float32Array(0)], cells: [null] });
    assert.deepEqual([flag.visible, cloth.visible], [true, false]);
  });

  test("uploads a sheet that rests once, and again when it moves, comes back or the object moves under it", (): void => {
    const { object, flag }: ReturnType<typeof drawnFlag> = drawnFlag();
    const parts: ILooseParts = prepareLooseParts({ object, parts: new Map([["flag", flag]]) }, rigOf(FLAG), new THREE.Matrix4());
    const cloth: THREE.Mesh = matterOf(object, "flag");
    const uploads = (...points: readonly number[]): number => {
      parts.write({ loose: [Float32Array.from(points)], cells: [null] });
      return (cloth.geometry.getAttribute("position") as THREE.BufferAttribute).version;
    };
    const hung: readonly number[] = [0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1];
    assert.equal(uploads(...hung), 1);
    for (let frame: number = 0; frame < 60; ++frame) assert.equal(uploads(...hung), 1);
    assert.equal(uploads(...hung.slice(0, 11), 2), 2);
    parts.write({ loose: [new Float32Array(0)], cells: [null] });
    assert.equal(uploads(...hung.slice(0, 11), 2), 3);
    object.position.set(1, 0, 0);
    assert.equal(uploads(...hung.slice(0, 11), 2), 4);
  });

  test("keeps the texture of the points of a cut that was prepared, and names one that was not", (): void => {
    const { object, flag }: ReturnType<typeof drawnFlag> = drawnFlag();
    const parts: ILooseParts = prepareLooseParts({ object, parts: new Map([["flag", flag]]) }, rigOf(FLAG), new THREE.Matrix4());
    // The sheet parts along its diagonal, and the points of the second triangle are counted anew.
    const cells: Uint32Array = Uint32Array.of(0, 1, 2, 3, 4, 5);
    const points: Float32Array = Float32Array.of(0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0, 1, 1);
    parts.write({ loose: [points], cells: [cells] });
    assert.deepEqual(readDrawFaults(matterOf(object, "flag")).map(({ code, category }: ReturnType<typeof readDrawFaults>[number]): readonly [string, string | undefined] => [code, category]), [["loose-cut-unknown", "warning"]]);

    parts.learn([{ part: 0, interval: { start: 1, end: 2 }, points: 6, cells, from: {
      points: Uint32Array.of(0, 0, 0, 1, 1, 1, 2, 2, 2, 0, 0, 0, 2, 2, 2, 0, 2, 3), weights: Float64Array.of(1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1),
    } } as unknown as IAutoMovieStagedLoose]);
    parts.write({ loose: [Float64Array.from(FLAG.type === "sheet" ? FLAG.rest : []) as unknown as Float32Array], cells: [null] });
    parts.write({ loose: [points], cells: [cells] });
    const cloth: THREE.Mesh = matterOf(object, "flag");
    assert.deepEqual(readDrawFaults(cloth), []);
    assert.deepEqual([3, 4, 5].map((vertex: number): readonly number[] => row(cloth, "uv", vertex)), [[0, 0], [1, 1], [0, 1]]);
  });

  test("hides every part that the matter is, and lets a part on it follow its points", (): void => {
    const { object, flag }: ReturnType<typeof drawnFlag> = drawnFlag();
    const hem: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.1), flag.material);
    const badge: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), new THREE.MeshStandardMaterial());
    badge.position.set(1, 0, 0.25);
    object.add(hem, badge);
    const loose: IAutoMovieRigLoose = { ...FLAG, parts: ["flag", "hem"], carries: [{ part: "badge", points: [{ index: 1, weight: 1 }] }] } as IAutoMovieRigLoose;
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

  test("lets a skinned part on the matter follow its points", (): void => {
    const { object, flag }: ReturnType<typeof drawnFlag> = drawnFlag();
    const geometry: THREE.PlaneGeometry = new THREE.PlaneGeometry(0.1, 0.1);
    geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(new Uint16Array(16), 4));
    geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4));
    const button: PosedSkinnedMesh = new PosedSkinnedMesh(geometry, new THREE.MeshStandardMaterial());
    const bone: THREE.Bone = new THREE.Bone();
    button.position.set(1, 0, 0.25);
    object.add(bone, button);
    object.updateMatrixWorld(true);
    button.bind(new THREE.Skeleton([bone]));
    // The body stands somewhere else than where its skin was bound.
    object.position.set(3, 0, 0);
    const corner = (): THREE.Vector3 => {
      object.updateMatrixWorld(true);
      button.invalidatePose();
      return button.getVertexPosition(0, new THREE.Vector3()).applyMatrix4(button.matrixWorld);
    };
    const loose: IAutoMovieRigLoose = { ...FLAG, carries: [{ part: "button", points: [{ index: 1, weight: 1 }] }] } as IAutoMovieRigLoose;
    const matter: ILooseParts = prepareLooseParts({ object, parts: new Map<string, THREE.Object3D>([["flag", flag], ["button", button]]) }, rigOf(loose), new THREE.Matrix4());
    // The corner rests at (0.95, 0.05, 0.25). A quarter turn about x takes y to z and z to -y.
    // The points of a sample stand where the body stands, so they need its 3 m themselves.
    matter.write({ loose: [Float32Array.of(3, 0, 0, 4, 0, 0, 4, 0, 1, 3, 0, 1)], cells: [null] });
    assert.ok(corner().distanceTo(new THREE.Vector3(3.95, -0.25, 0.05)) <= 1e-6, corner().toArray().join(" "));
    matter.write({ loose: [new Float32Array(0)], cells: [null] });
    assert.ok(corner().distanceTo(new THREE.Vector3(3.95, 0.05, 0.25)) <= 1e-6, corner().toArray().join(" "));
  });

  test("bends a part with the matter below it, and shows it straight again without points", (): void => {
    const { object, flag }: ReturnType<typeof drawnFlag> = drawnFlag();
    const print: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshStandardMaterial());
    print.position.set(0.5, 0.5, 0.125);
    object.add(print);
    const straight: THREE.BufferGeometry = print.geometry;
    const loose: IAutoMovieRigLoose = { ...FLAG, carries: [{ part: "print", points: [{ index: 0, weight: 1 }], bends: true }] } as IAutoMovieRigLoose;
    const matter: ILooseParts = prepareLooseParts({ object, parts: new Map([["flag", flag], ["print", print]]) }, rigOf(loose), new THREE.Matrix4());
    // At rest nothing moves.
    matter.write({ loose: [Float32Array.from(loose.type === "sheet" ? loose.rest : [])], cells: [null] });
    assert.deepEqual([0, 1, 2, 3].map((vertex: number): readonly number[] => row(print, "position", vertex)), [[-0.25, 0.25, 0], [0.25, 0.25, 0], [-0.25, -0.25, 0], [0.25, -0.25, 0]]);
    // A quarter turn about x and a stretch along x to twice the width. The print stands off by 0.125 along the normal, now -y.
    matter.write({ loose: [Float32Array.of(0, 0, 0, 2, 0, 0, 2, 0, 1, 0, 0, 1)], cells: [null] });
    assert.deepEqual([0, 1, 2, 3].map((vertex: number): readonly number[] => row(print, "position", vertex)),
      [[0.5, -0.125, 0.75], [1.5, -0.125, 0.75], [0.5, -0.125, 0.25], [1.5, -0.125, 0.25]].map(([x, y, z]: number[]): readonly number[] => [x! - 0.5, y! - 0.5, z! - 0.125]));
    assert.deepEqual(row(print, "normal", 0), [0, -1, 0]);

    matter.write({ loose: [new Float32Array(0)], cells: [null] });
    assert.equal(print.geometry, straight);
  });

  test("bends a part along a cord by the direction of the cord", (): void => {
    const object: THREE.Group = new THREE.Group();
    const tape: THREE.Mesh = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([0.5, 0, 0.1, 1.5, 0, 0.1], 3)), new THREE.MeshStandardMaterial());
    object.add(tape);
    const rope: IAutoMovieRigLoose = {
      type: "cord", id: "rope", rest: Float64Array.of(0, 0, 0, 1, 0, 0, 2, 0, 0), radius: 0.1, closed: false,
      carries: [{ part: "tape", points: [{ index: 0, weight: 1 }], bends: true }],
    } as unknown as IAutoMovieRigLoose;
    const parts: ILooseParts = prepareLooseParts({ object, parts: new Map([["tape", tape]]) }, rigOf(rope), new THREE.Matrix4());
    // The whole cord turns from x to z, so what stood on its side towards z stands towards -x.
    parts.write({ loose: [Float32Array.of(0, 0, 0, 0, 0, 1, 0, 0, 2)], cells: [null] });
    assert.deepEqual([0, 1].map((vertex: number): readonly number[] => row(tape, "position", vertex)), [[-0.1, 0, 0.5], [-0.1, 0, 1.5]]);
  });

  test("states the solids of a cord for the checks, by its cells and its radius", (): void => {
    const object: THREE.Group = new THREE.Group();
    const rope: IAutoMovieRigLoose = {
      type: "cord", id: "rope", rest: Float64Array.of(0, 0, 0, 1, 0, 0, 1, 1, 0), radius: 0.1, closed: true,
    } as unknown as IAutoMovieRigLoose;
    const parts: ILooseParts = prepareLooseParts({ object, parts: new Map() }, rigOf(rope), new THREE.Matrix4());
    parts.write({ loose: [Float32Array.of(0, 0, 0, 1, 0, 0, 1, 2, 0)], cells: [null] });
    const solids: NonNullable<ReturnType<typeof readBoundCollisionCapsules>> = readBoundCollisionCapsules(matterOf(object, "rope"))!;
    assert.deepEqual([Array.from(solids.points), solids.segments, solids.radius], [[0, 0, 0, 1, 0, 0, 1, 2, 0], [0, 1, 1, 2, 2, 0], 0.1]);
    parts.write({ loose: [Float32Array.of(0, 0, 0, 1, 0, 0, 1, 2, 0)], cells: [Uint32Array.of(1, 2)] });
    assert.deepEqual(Array.from(readBoundCollisionCapsules(matterOf(object, "rope"))!.segments!), [1, 2]);
  });

  test("draws matter without a part in the model, leaves loose joints alone, and starts anew when it is bound again", (): void => {
    const { object, flag }: ReturnType<typeof drawnFlag> = drawnFlag();
    const joints: IAutoMovieRigLoose = { type: "joints", id: "tail", joints: ["tail"] } as const;
    const rope: IAutoMovieRigLoose = { ...FLAG, id: "banner" } as IAutoMovieRigLoose;
    const target: Parameters<typeof prepareLooseParts>[0] = { object, parts: new Map([["flag", flag]]) };
    const sample: Parameters<ILooseParts["write"]>[0] = { loose: [new Float32Array(0), Float32Array.from([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), Float32Array.from([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0])], cells: [null, null, null] };
    const released: string[] = [];
    prepareLooseParts(target, rigOf(joints, rope, FLAG), new THREE.Matrix4(), (): void => void released.push("one")).write(sample);
    assert.deepEqual(object.children.map(({ name, visible }: THREE.Object3D): readonly [string, boolean] => [name, visible]), [["", false], ["banner#loose", true], ["flag#loose", true]]);
    assert.deepEqual(readDrawFaults(matterOf(object, "banner").material as THREE.Material).map(({ code }: ReturnType<typeof readDrawFaults>[number]): string => code), ["material-missing"]);
    // Two geometries and the plain material.
    assert.equal(released.length, 3);

    prepareLooseParts(target, rigOf(FLAG), new THREE.Matrix4());
    assert.deepEqual(object.children.map(({ name, visible }: THREE.Object3D): readonly [string, boolean] => [name, visible]), [["", true], ["flag#loose", false]]);
  });

  test("draws a flat cord with its thickness and width turned by flat.out and root", (): void => {
    const object: THREE.Group = new THREE.Group();
    const strap: IAutoMovieRigLoose = {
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
    const positions: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = drawn.geometry.getAttribute("position");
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
    const loose: IAutoMovieRigLoose = { ...FLAG, parts: ["left", "right"] } as IAutoMovieRigLoose;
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
      cloth.geometry.groups.reduce((sum: number, group: THREE.GeometryGroup): number => sum + group.count, 0),
      cloth.geometry.index!.count,
    );
    // Changing one part's material updates the grouped loose mesh too.
    const green: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ color: 0x00ff00 });
    right.material = green;
    parts.write({ loose: [Float32Array.of(0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0)], cells: [null] });
    assert.deepEqual(cloth.material, [red, green]);
  });
});

test("a motion distributes each block once across all the sheets", () => {
  assert.ok(FLAG.type === "sheet");
  const places = Float32Array.from(FLAG.rest);
  for (const count of [0, 8, 16]) {
    const object = new THREE.Group();
    const sheets = Array.from({ length: count }, (_, i) => ({ ...FLAG, id: String(i) }));
    const parts = prepareLooseParts({ object, parts: new Map() }, rigOf(...sheets), new THREE.Matrix4());
    let reads = 0;
    const blocks = sheets.map((_, i): IAutoMovieStagedLoose => ({
      get part(): number { ++reads; return i; },
      interval: { start: 0, end: 1 }, points: 4, step: 1, link: -1,
      places, speeds: new Float32Array(12), error: 0, depth: null,
    }));
    const write = parts.learn(blocks);
    write({ loose: sheets.map(() => places), cells: sheets.map(() => null) }, 0, "right");
    assert.equal(reads, count);
    for (const { id } of sheets) assert.ok(matterOf(object, id).visible);
  }
});

test("assigns triangle material slots in prepareDrawnParts with a linear cursor instead of per-triangle groups.find", (): void => {
  const groupCount: number = 50;
  const trisPerGroup: number = 10;
  const triCount: number = groupCount * trisPerGroup;
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.BufferAttribute(new Float32Array(triCount * 9), 3),
  );
  const materials: THREE.Material[] = Array.from(
    { length: groupCount },
    (): THREE.Material => new THREE.MeshBasicMaterial(),
  );
  for (let g: number = 0; g < groupCount; ++g)
    geometry.addGroup(g * trisPerGroup * 3, trisPerGroup * 3, g);
  let groupReads: number = 0;
  geometry.groups = new Proxy(geometry.groups, {
    get(target, prop, receiver): unknown {
      if (typeof prop === "string" && /^\d+$/u.test(prop)) ++groupReads;
      return Reflect.get(target, prop, receiver);
    },
  });
  const mesh: THREE.Mesh = new THREE.Mesh(geometry, materials);
  const drawn = prepareDrawnParts([{ mesh, toBody: new THREE.Matrix4() }]);
  assert.equal(drawn.triangleSlots.length, triCount);
  for (let t: number = 0; t < triCount; ++t)
    assert.equal(drawn.triangleSlots[t], Math.floor(t / trisPerGroup));
  // Linear cursor reads <= 250 group entries, not ~12,500+ from per-triangle groups.find.
  assert.ok(groupReads <= 250, `expected <= 250 group reads, got ${groupReads}`);
  geometry.dispose();
  for (const m of materials) m.dispose();
});

test("updates bendCarriedPart across frames without per-frame Array.from scratch allocations", (): void => {
  const cordLoose: IAutoMovieRigLooseCord = {
    type: "cord",
    id: "rope",
    rest: Float64Array.of(0, 0, 0, 1, 0, 0, 2, 0, 0),
    radius: 0.05,
    ends: "flat",
  } as unknown as IAutoMovieRigLooseCord;
  const object: THREE.Group = new THREE.Group();
  const tape: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2));
  tape.position.set(1, 0, 0);
  object.add(tape);
  object.updateMatrixWorld(true);
  const carried = bendCarriedPart(cordLoose, object, tape, Float32Array.from(cordLoose.rest));
  const write = carried.learn([]);
  const straight = tape.geometry;
  try {
    assert.ok(write(Float32Array.of(0, 0, 0, 1, 0.1, 0, 2, 0, 0), null));
    const bent = tape.geometry;
    assert.notEqual(bent, straight);
    const position = bent.getAttribute("position");
    const normal = bent.getAttribute("normal");
    const arrayFromSpy = vi.spyOn(Array, "from");
    try {
      for (let i: number = 1; i <= 10; ++i) {
        const before: number = position.getY(0);
        assert.ok(write(Float32Array.of(0, 0, 0, 1, 0.1 * (i + 1), 0, 2, 0, 0), null));
        assert.equal(tape.geometry, bent);
        assert.equal(bent.getAttribute("position"), position);
        assert.equal(bent.getAttribute("normal"), normal);
        assert.ok(position.getY(0) > before);
      }
      assert.equal(arrayFromSpy.mock.calls.length, 0);
    } finally {
      arrayFromSpy.mockRestore();
    }
    assert.ok(write(null, null));
    assert.equal(tape.geometry, straight);
  } finally {
    carried.dispose();
  }
});
