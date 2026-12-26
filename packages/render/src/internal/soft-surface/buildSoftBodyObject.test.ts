import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSoftBodySurface } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderSoftBodyObject } from "../../scene/geometry/IAutoMovieRenderSoftBodyObject";
import { isInterleavedBufferAttribute } from "../three-kinds/isInterleavedBufferAttribute";
import { buildSoftBodyObject } from "./buildSoftBodyObject";

function triangle(step: number, offset: number): IAutoMovieSoftBodySurface {
  return {
    domain: "sheet",
    step,
    mesh: {
      positions: [offset, 0, 0, offset + 1, 0, 0, offset, 0, 1],
      normals: [0, 1, 0, 0, 1, 0, 0, 1, 0],
      uvs: [0, 0, 1, 0, 0, 1],
      indices: [0, 2, 1],
      skin: null,
    },
    bounds: { min: { x: offset, y: 0, z: 0 }, max: { x: offset + 1, y: 0, z: 1 } },
  };
}

function quad(step: number): IAutoMovieSoftBodySurface {
  return {
    domain: "sheet",
    step,
    mesh: {
      positions: [0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 1],
      normals: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
      uvs: [0, 0, 1, 0, 0, 1, 1, 1],
      indices: [0, 2, 1, 1, 2, 3],
      skin: null,
    },
    bounds: null,
  };
}

function observeDispose(target: THREE.EventDispatcher<{ dispose: object }>): () => boolean {
  let disposed: boolean = false;
  target.addEventListener("dispose", (): void => {
    disposed = true;
  });
  return (): boolean => disposed;
}

describe("buildSoftBodyObject", (): void => {
  test("draws the surface with its bounds' culling sphere and frame metadata", (): void => {
    const body: IAutoMovieRenderSoftBodyObject = buildSoftBodyObject({ surface: triangle(3, 0), status: "solved" });
    const sphere: THREE.Sphere | null = body.object.geometry.boundingSphere;
    assert.ok(sphere !== null);
    // Centre (0.5, 0, 0.5); radius half the diagonal |(1, 0, 1)|.
    assert.deepEqual(sphere.center.toArray(), [0.5, 0, 0.5]);
    assert.ok(Math.abs(sphere.radius - Math.SQRT1_2) < 1e-12);
    assert.deepEqual(Array.from(body.object.geometry.getAttribute("position").array), [0, 0, 0, 1, 0, 0, 0, 0, 1]);
    assert.deepEqual(
      [body.object.name, body.object.visible, body.object.userData.domain, body.object.userData.step, body.object.userData.status],
      ["soft:sheet", true, "sheet", 3, "solved"],
    );
  });

  test("rewrites the same buffers for a frame of the same sizes", (): void => {
    const body: IAutoMovieRenderSoftBodyObject = buildSoftBodyObject({ surface: triangle(1, 0), status: "solved" });
    const geometry: THREE.BufferGeometry = body.object.geometry;
    const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = geometry.getAttribute("position");
    const index: THREE.BufferAttribute | null = geometry.getIndex();
    assert.ok(!isInterleavedBufferAttribute(position), "a plain position buffer");
    assert.ok(index !== null, "a plain index buffer");
    const version: number = position.version;
    const indexVersion: number = index.version;
    body.update({ surface: triangle(2, 5), status: "rest" });
    assert.equal(body.object.geometry, geometry);
    assert.equal(geometry.getAttribute("position"), position);
    assert.equal(geometry.getIndex(), index);
    assert.deepEqual(Array.from(position.array), [5, 0, 0, 6, 0, 0, 5, 0, 1]);
    assert.equal(position.version, version + 1);
    // The same triangles and chart are not uploaded again.
    assert.deepEqual([index.version, (geometry.getAttribute("uv") as THREE.BufferAttribute).version], [indexVersion, 0]);
    assert.deepEqual(geometry.boundingSphere?.center.toArray(), [5.5, 0, 0.5]);
    assert.deepEqual([body.object.userData.step, body.object.userData.status], [2, "rest"]);
    const next: IAutoMovieSoftBodySurface = triangle(3, 5);
    body.update({
      surface: { ...next, mesh: { ...next.mesh, indices: [0, 1, 2], uvs: [0.1, 0, 1, 0, 0, 1] } }, status: "rest",
    });
    assert.deepEqual([...index.array], [0, 1, 2]);
    assert.equal(index.version, indexVersion + 1);
    assert.equal(geometry.getAttribute("uv").getX(0), Math.fround(0.1));
  });

  test("swaps in a new geometry when index width crosses the Uint16 primitive-restart threshold", (): void => {
    // 65,536 vertices, of which the triangle names only some, so the frames differ in no size.
    const positions: number[] = new Array<number>(3 * 0x10000).fill(0);
    const reaching = (step: number, last: number): IAutoMovieSoftBodySurface => ({
      ...triangle(step, 0),
      mesh: { ...triangle(step, 0).mesh, positions, indices: [0, 2, last] },
    });
    const body: IAutoMovieRenderSoftBodyObject = buildSoftBodyObject({ surface: reaching(1, 1), status: "solved" });
    const previous: THREE.BufferGeometry = body.object.geometry;
    const retired: () => boolean = observeDispose(previous);
    assert.ok(previous.getIndex()?.array instanceof Uint16Array);
    body.update({ surface: reaching(2, 0xffff), status: "solved" });
    assert.notEqual(body.object.geometry, previous);
    assert.equal(retired(), true);
    assert.ok(body.object.geometry.getIndex()?.array instanceof Uint32Array);
    assert.deepEqual(Array.from(body.object.geometry.getIndex()?.array ?? []), [0, 2, 0xffff]);
  });

  test("swaps in a new geometry for a frame of other sizes and retires the old one", (): void => {
    const body: IAutoMovieRenderSoftBodyObject = buildSoftBodyObject({ surface: triangle(1, 0), status: "solved" });
    const previous: THREE.BufferGeometry = body.object.geometry;
    const retired: () => boolean = observeDispose(previous);
    body.update({ surface: quad(2), status: "derived" });
    assert.notEqual(body.object.geometry, previous);
    assert.equal(retired(), true);
    assert.deepEqual(Array.from(body.object.geometry.getIndex()?.array ?? []), [0, 2, 1, 1, 2, 3]);
    // A surface without bounds is hidden and culled by an empty sphere.
    assert.deepEqual([body.object.visible, body.object.geometry.boundingSphere?.radius], [false, 0]);
  });

  test("hides a surface without triangles and gives a missing attribute an empty buffer", (): void => {
    const cord: IAutoMovieSoftBodySurface = {
      domain: "cord",
      step: 0,
      mesh: { positions: [0, 0, 0, 0, -1, 0], normals: [], uvs: [], indices: [], skin: null },
      bounds: null,
    };
    const body: IAutoMovieRenderSoftBodyObject = buildSoftBodyObject({ surface: cord, status: "not-run" });
    const geometry: THREE.BufferGeometry = body.object.geometry;
    assert.deepEqual(
      [
        body.object.visible,
        geometry.boundingSphere?.radius,
        geometry.getAttribute("position").count,
        geometry.getAttribute("normal").array.length,
        geometry.getAttribute("uv").array.length,
        geometry.getIndex()?.array.length ?? 0,
        body.object.userData.status,
      ],
      [false, 0, 2, 0, 0, 0, "not-run"],
    );
  });

  test("keeps a failed retirement's cause, refuses later updates and still closes the rest once", (): void => {
    const body: IAutoMovieRenderSoftBodyObject = buildSoftBodyObject({ surface: triangle(1, 0), status: "solved" });
    const failure: Error = new Error("old geometry retirement");
    let prior: number = 0;
    body.object.geometry.addEventListener("dispose", (): void => {
      ++prior;
      throw failure;
    });
    assert.throws((): void => body.update({ surface: quad(2), status: "solved" }), (error: unknown): boolean => error === failure);
    let current: number = 0;
    body.object.geometry.addEventListener("dispose", (): void => void ++current);
    const material: THREE.Material | THREE.Material[] = body.object.material;
    assert.ok(material instanceof THREE.Material);
    let materials: number = 0;
    material.addEventListener("dispose", (): void => void ++materials);
    assert.throws((): void => body.update({ surface: triangle(3, 0), status: "solved" }), (error: unknown): boolean => error === failure);
    assert.throws((): void => body.dispose(), (error: unknown): boolean => error === failure);
    assert.throws((): void => body.dispose(), (error: unknown): boolean => error === failure);
    assert.deepEqual([prior, current, materials], [1, 1, 1]);
  });

  test("closes on dispose, retiring its geometry and only the material it created", (): void => {
    const borrowed: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const borrowedRetired: () => boolean = observeDispose(borrowed);
    const sharing: IAutoMovieRenderSoftBodyObject = buildSoftBodyObject({ surface: triangle(1, 0), status: "solved", material: borrowed });
    const geometryRetired: () => boolean = observeDispose(sharing.object.geometry);
    sharing.dispose();
    assert.deepEqual([geometryRetired(), borrowedRetired()], [true, false]);
    assert.throws((): void => sharing.update({ surface: triangle(2, 0), status: "solved" }), /closed/u);
    const owning: IAutoMovieRenderSoftBodyObject = buildSoftBodyObject({ surface: triangle(1, 0), status: "solved" });
    const material: THREE.Material | THREE.Material[] = owning.object.material;
    assert.ok(material instanceof THREE.Material);
    const ownedRetired: () => boolean = observeDispose(material);
    owning.dispose();
    assert.equal(ownedRetired(), true);
  });
});
