import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test, vi } from "vitest";

import type { ISurfaceGraphicAnchor } from "./ISurfaceGraphicAnchor";
import type { ISurfaceClip } from "./ISurfaceClip";
import { SURFACE_GRAPHIC_FULL_BOX } from "./SURFACE_GRAPHIC_FULL_BOX";
import { clipSurfaceGraphicGeometry } from "./clipSurfaceGraphicGeometry";
import { createSurfaceGraphicQuad } from "./createSurfaceGraphicQuad";
import { followSurfaceGraphic } from "./followSurfaceGraphic";
import { readSurfaceRelief } from "./readSurfaceRelief";

interface IPrint {
  source: THREE.Group;
  sheet: THREE.BufferGeometry;
}

/** A 1 by 0.5 m print on the middle of a cloth, placed away from the origin. */
function print(cloth: THREE.Mesh, key?: THREE.Object3D): IPrint {
  const source: THREE.Group = new THREE.Group();
  source.position.set(3, -2, 5);
  source.rotation.set(0.3, 0.7, -0.2);
  const root: THREE.Group = new THREE.Group();
  source.add(cloth, root);
  source.updateMatrixWorld(true);
  const cells: ISurfaceClip | undefined = readSurfaceRelief(source, root, 1, 0.5);
  assert.ok(cells !== undefined);
  const anchors: ISurfaceGraphicAnchor[] = [];
  const sheet: THREE.BufferGeometry = clipSurfaceGraphicGeometry(
    createSurfaceGraphicQuad(1, 0.5, SURFACE_GRAPHIC_FULL_BOX), cells, anchors,
  );
  followSurfaceGraphic(root, cells.cells, [{ geometry: sheet, anchors, ...(key === undefined ? {} : { key }) }]);
  source.updateMatrixWorld(true);
  return { source, sheet };
}

/** A flat cloth facing up, 2 by 1 m, and its places when it is bent. */
function cloth(): { geometry: THREE.PlaneGeometry; bent: Float32Array } {
  const geometry: THREE.PlaneGeometry = new THREE.PlaneGeometry(2, 1, 8, 4);
  geometry.rotateX(-Math.PI / 2);
  const bent: Float32Array = Float32Array.from(geometry.getAttribute("position").array);
  for (let i: number = 0; i < bent.length; i += 3) bent[i + 1] = bent[i]! + 1;
  return { geometry, bent };
}

/** The print lies on the slope y = x + 1 and faces as it does. */
function assertBent({ sheet }: IPrint, uv: readonly number[]): void {
  const position = sheet.getAttribute("position");
  const normal = sheet.getAttribute("normal");
  assert.ok(position.count > 0);
  for (let i: number = 0; i < position.count; ++i) {
    assert.ok(Math.abs(position.getY(i) - position.getX(i) - 1) < 1e-5);
    assert.ok(Math.abs(normal.getX(i) + Math.SQRT1_2) < 1e-5 && Math.abs(normal.getY(i) - Math.SQRT1_2) < 1e-5);
    // Each point of the cloth keeps its point of the picture.
    assert.ok(Math.abs(uv[2 * i]! - position.getX(i) - 0.5) < 1e-5);
  }
  assert.ok(sheet.boundingSphere!.center.y > 0.9);
}

describe("followSurfaceGraphic", (): void => {
  test("follows a rigid carrier and a replacement attribute at the same version", (): void => {
    const { geometry, bent } = cloth();
    const mesh: THREE.Mesh = new THREE.Mesh(geometry);
    const made: IPrint = print(mesh);
    const position: THREE.BufferAttribute = made.sheet.getAttribute("position") as THREE.BufferAttribute;
    assert.equal(position.version, 0);
    mesh.position.y = 0.25;
    made.source.updateMatrixWorld();
    for (let i: number = 0; i < position.count; ++i)
      assert.ok(Math.abs(position.getY(i) - 0.25) < 1e-6);
    assert.equal(position.version, 1);
    made.source.updateMatrixWorld();
    assert.equal(position.version, 1);
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(bent, 3));
    made.source.updateMatrixWorld();
    for (let i: number = 0; i < position.count; ++i)
      assert.ok(Math.abs(position.getY(i) - position.getX(i) - 1.25) < 1e-5);
    assert.equal(position.version, 2);
  });

  test("keeps a print on a cloth that a shape bends, and brings it back", (): void => {
    const { geometry, bent } = cloth();
    geometry.morphAttributes.position = [new THREE.Float32BufferAttribute(bent, 3)];
    const mesh: THREE.Mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial());
    const made: IPrint = print(mesh);
    const rest: number[] = Array.from(made.sheet.getAttribute("position").array);
    const uv: number[] = Array.from(made.sheet.getAttribute("uv").array);
    mesh.morphTargetInfluences![0] = 1;
    made.source.updateMatrixWorld();
    assertBent(made, uv);
    assert.deepEqual(Array.from(made.sheet.getAttribute("uv").array), uv);
    mesh.morphTargetInfluences![0] = 0;
    made.source.updateMatrixWorld();
    const back: ArrayLike<number> = made.sheet.getAttribute("position").array;
    rest.forEach((value: number, i: number): void => assert.ok(Math.abs(back[i]! - value) < 1e-6));
  });

  test("writes a print only while it shows and its posed cloth moves", (): void => {
    const { geometry, bent } = cloth();
    geometry.morphAttributes.position = [new THREE.Float32BufferAttribute(bent, 3)];
    const mesh: THREE.Mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial());
    const key: THREE.Group = new THREE.Group();
    const made: IPrint = print(mesh, key);
    const position: THREE.BufferAttribute = made.sheet.getAttribute("position") as THREE.BufferAttribute;
    const versions: number[] = [];
    const update = (): void => {
      made.source.updateMatrixWorld();
      versions.push(position.version);
    };
    update();
    update();
    key.visible = false;
    mesh.morphTargetInfluences![0] = 1;
    update();
    key.visible = true;
    update();
    update();
    const first: number = versions[0]!;
    assert.deepEqual(versions, [first, first, first, first + 1, first + 1]);
    assertBent(made, Array.from(made.sheet.getAttribute("uv").array));
  });

  test("follows a cloth whose vertices are written anew, and leaves a still one alone", (): void => {
    const { geometry, bent } = cloth();
    const made: IPrint = print(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial()));
    const uv: number[] = Array.from(made.sheet.getAttribute("uv").array);
    const position: THREE.BufferAttribute = made.sheet.getAttribute("position") as THREE.BufferAttribute;
    assert.equal(position.version, 0);
    const drawn: THREE.BufferAttribute = geometry.getAttribute("position") as THREE.BufferAttribute;
    drawn.copyArray(bent);
    drawn.needsUpdate = true;
    made.source.updateMatrixWorld();
    assertBent(made, uv);
    const { version } = position;
    made.source.updateMatrixWorld();
    assert.equal(position.version, version);
  });

  test("writes only the part of a print that a moved corner of the cloth reaches", (): void => {
    const { geometry } = cloth();
    const made: IPrint = print(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial()));
    const position: THREE.BufferAttribute = made.sheet.getAttribute("position") as THREE.BufferAttribute;
    const at = (attribute: THREE.BufferAttribute, x: number, z: number): number[] =>
      Array.from({ length: attribute.count }, (_, i) => i).filter(
        (i) => Math.abs(attribute.getX(i) - x) < 1e-6 && Math.abs(attribute.getZ(i) - z) < 1e-6,
      );
    const far: number[] = Array.from({ length: position.count }, (_, i) => i)
      .filter((i) => position.getX(i) > 0.25);
    const near: number[] = at(position, -0.5, -0.25);
    assert.ok(far.length > 0 && near.length > 0);
    // A mark that only a rewrite would take away.
    for (const i of far) position.setY(i, 7);
    const drawn: THREE.BufferAttribute = geometry.getAttribute("position") as THREE.BufferAttribute;
    const [corner] = at(drawn, -0.5, -0.25);
    drawn.setY(corner!, 0.1);
    drawn.needsUpdate = true;
    made.source.updateMatrixWorld();
    assert.equal(position.version, 1);
    for (const i of near) assert.ok(Math.abs(position.getY(i) - 0.1) < 1e-6);
    for (const i of far) assert.equal(position.getY(i), 7);
    made.source.updateMatrixWorld();
    assert.equal(position.version, 1);
  });

  test("skips CPU vertex reads when pose is unchanged or all sheets are hidden", (): void => {
    const { geometry, bent } = cloth();
    geometry.morphAttributes.position = [new THREE.Float32BufferAttribute(bent, 3)];
    const mesh: THREE.Mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial());
    const key: THREE.Group = new THREE.Group();
    const made: IPrint = print(mesh, key);
    const uv: number[] = Array.from(made.sheet.getAttribute("uv").array);
    const readSpy = vi.spyOn(mesh, "getVertexPosition");
    try {
      // Unchanged pose across repeated updates must not re-skin vertices on CPU.
      for (let i: number = 0; i < 4; ++i) made.source.updateMatrixWorld();
      assert.equal(readSpy.mock.calls.length, 0);

      // Hidden graphic skips CPU pose reads until shown again.
      key.visible = false;
      mesh.morphTargetInfluences![0] = 1;
      made.source.updateMatrixWorld();
      assert.equal(readSpy.mock.calls.length, 0);

      // Showing it reads once and produces the bent sheet.
      key.visible = true;
      made.source.updateMatrixWorld();
      assert.ok(readSpy.mock.calls.length > 0);
      assertBent(made, uv);

      // Subsequent unchanged updates stay at zero reads.
      readSpy.mockClear();
      made.source.updateMatrixWorld();
      assert.equal(readSpy.mock.calls.length, 0);
    } finally {
      readSpy.mockRestore();
    }
  });
});
