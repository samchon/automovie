import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { bindFormationClip } from "../formation-instancing/bindFormationClip";
import { DUAL_QUATERNION_DEFORMATION } from "../skeletal-pose/DUAL_QUATERNION_DEFORMATION";
import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import { createFormationClipLiteral } from "../test/render/createFormationClipLiteral";
import { bindVertexDeformations } from "../vertex-deformation/bindVertexDeformations";
import type { ISurfaceClip } from "./ISurfaceClip";
import { SURFACE_GRAPHIC_FULL_BOX } from "./SURFACE_GRAPHIC_FULL_BOX";
import { clipSurfaceGraphicGeometry } from "./clipSurfaceGraphicGeometry";
import { createSurfaceGraphicQuad } from "./createSurfaceGraphicQuad";
import { cutSurfaceOutline } from "./cutSurfaceOutline";
import { prepareSurfaceClip } from "./prepareSurfaceClip";
import { readSurfaceRelief } from "./readSurfaceRelief";

describe("readSurfaceRelief", (): void => {
  /** A prop of meshes with a graphic's root at a height over its middle. */
  function prop(height: number, ...meshes: THREE.Mesh[]): [THREE.Group, THREE.Group] {
    const source: THREE.Group = new THREE.Group();
    source.position.set(3, -2, 5);
    source.rotation.set(0.3, 0.7, -0.2);
    source.add(...meshes);
    const root: THREE.Group = new THREE.Group();
    root.position.y = height;
    source.add(root);
    return [source, root];
  }
  function lay(cells: ISurfaceClip | undefined, width: number, depth: number): THREE.BufferGeometry {
    assert.ok(cells !== undefined);
    return clipSurfaceGraphicGeometry(createSurfaceGraphicQuad(width, depth, SURFACE_GRAPHIC_FULL_BOX), cells);
  }

  test("lays a label on the curve of a bottle with its picture unchanged from the front", (): void => {
    const bottle: THREE.Mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.2, 64), new THREE.MeshBasicMaterial());
    // Its axis along the label's height, its surface 0.04 m before the axis.
    bottle.rotation.x = Math.PI / 2;
    const [source, root] = prop(0.04, bottle);
    const label: THREE.BufferGeometry = lay(readSurfaceRelief(source, root, 0.05, 0.08), 0.05, 0.08);
    const position = label.getAttribute("position");
    const normal = label.getAttribute("normal");
    const uv = label.getAttribute("uv");
    let lowest: number = 0;
    for (let i: number = 0; i < position.count; ++i) {
      const [x, y, z]: number[] = [position.getX(i), position.getY(i), position.getZ(i)];
      const radius: number = AutoMovieGeometryMath.hypot(x!, y! + 0.04);
      assert.ok(radius <= 0.04 + 1e-6 && radius >= 0.04 * AutoMovieGeometryMath.cos(Math.PI / 64) - 1e-6, `${radius}`);
      // The drawn normal leans as the cylinder does.
      assert.ok(Math.abs(normal.getX(i) - x! / 0.04) < 2e-3 && normal.getY(i) > 0);
      assert.ok(Math.abs(uv.getX(i) - (x! / 0.05 + 0.5)) < 1e-5 && Math.abs(uv.getY(i) - (z! / 0.08 + 0.5)) < 1e-5);
      lowest = Math.min(lowest, y!);
    }
    // At its sides, 0.025 m from the middle, the label is 0.0088 m further back.
    assert.ok(Math.abs(lowest - (Math.sqrt((0.04 * 0.04) - (0.025 * 0.025)) - 0.04)) < 1e-4, `${lowest}`);
  });

  test("stays in the plane of a board, under the pane before it", (): void => {
    const board: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 0.1, 1), new THREE.MeshBasicMaterial());
    const pane: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 0.01, 1), new THREE.MeshBasicMaterial());
    pane.position.y = 0.2;
    const [source, root] = prop(0.05, board, pane);
    const position = lay(readSurfaceRelief(source, root, 2, 1), 2, 1).getAttribute("position");
    assert.ok(position.count > 0);
    for (let i: number = 0; i < position.count; ++i) assert.ok(Math.abs(position.getY(i)) < 1e-6);
  });

  test("leaves a face alone that hangs free or reaches past the surface", (): void => {
    const board = (): THREE.Mesh => new THREE.Mesh(new THREE.BoxGeometry(2, 0.1, 1), new THREE.MeshBasicMaterial());
    assert.equal(readSurfaceRelief(...prop(0.2, board()), 1, 1), undefined);
    assert.equal(readSurfaceRelief(...prop(0.05, board()), 2.1, 1), undefined);
    assert.equal(readSurfaceRelief(...prop(0), 1, 1), undefined);
    // An outline inside the board is all that has to lie on it.
    assert.notEqual(readSurfaceRelief(...prop(0.05, board()), 4, 1, prepareSurfaceClip(cutSurfaceOutline([
      { x: -0.5, z: -0.5 }, { x: 0.5, z: -0.5 }, { x: 0.5, z: 0.5 }, { x: -0.5, z: 0.5 },
    ]))), undefined);
  });

  test("reads a GPU-deformed skin and a crowd member mesh, and reports an unread custom shader", (): void => {
    const skinGeo: THREE.PlaneGeometry = new THREE.PlaneGeometry(2, 1, 2, 1);
    skinGeo.rotateX(-Math.PI / 2);
    const n: number = skinGeo.getAttribute("position").count;
    skinGeo.setAttribute("skinIndex", new THREE.BufferAttribute(new Uint16Array(n * 4), 4));
    skinGeo.setAttribute(
      "skinWeight",
      new THREE.BufferAttribute(
        Float32Array.from({ length: n * 4 }, (_, i): number => (i % 4 === 0 ? 1 : 0)),
        4,
      ),
    );
    const skin: PosedSkinnedMesh = new PosedSkinnedMesh(skinGeo, new THREE.MeshBasicMaterial(), "dual-quaternion");
    const bone: THREE.Bone = new THREE.Bone();
    skin.add(bone);
    skin.bind(new THREE.Skeleton([bone]));
    bindVertexDeformations(skin, [DUAL_QUATERNION_DEFORMATION]);
    assert.notEqual(readSurfaceRelief(...prop(0, skin), 1, 0.5), undefined);

    const crowdGeo: THREE.PlaneGeometry = new THREE.PlaneGeometry(2, 1, 1, 1);
    crowdGeo.rotateX(-Math.PI / 2);
    const cn: number = crowdGeo.getAttribute("position").count;
    crowdGeo.setAttribute("automovieRows", new THREE.BufferAttribute(new Uint16Array(cn * 4), 4));
    crowdGeo.setAttribute(
      "automovieShares",
      new THREE.BufferAttribute(
        Float32Array.from({ length: cn * 4 }, (_, i): number => (i % 4 === 0 ? 1 : 0)),
        4,
      ),
    );
    const crowd: THREE.InstancedMesh = new THREE.InstancedMesh(crowdGeo, new THREE.MeshBasicMaterial(), 3);
    crowd.userData.automovieSlots = [0, 1, 2];
    bindFormationClip(crowd, createFormationClipLiteral());
    const batches: ISurfaceClip[] = [];
    const relief: ISurfaceClip | undefined = readSurfaceRelief(
      ...prop(0, crowd),
      1,
      0.5,
      undefined,
      { batches },
    );
    assert.notEqual(relief, undefined);
    assert.equal(batches.length, 1);

    const foreign: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 0.1, 1), new THREE.ShaderMaterial());
    const unread: string[] = [];
    assert.equal(
      readSurfaceRelief(...prop(0.05, foreign), 1, 0.5, undefined, {
        unread: (reason: string): void => void unread.push(reason),
      }),
      undefined,
    );
    assert.deepEqual(unread, ["custom-vertex-program"]);
  });
});
