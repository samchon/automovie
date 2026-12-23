import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieInspectionPick, IAutoMovieInspectionPickHit } from "@automovie/interface";
import * as THREE from "three";

import { pickInspection } from "./pickInspection";

describe("pickInspection", (): void => {
  /** Distances and weights read from float32 vertex buffers. */
  const TOLERANCE: number = 1e-6;
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);

  function close(actual: readonly number[], expected: readonly number[], name: string): void {
    assert.equal(actual.length, expected.length, `${name}: ${actual.join(",")}`);
    for (const [index, value] of actual.entries())
      assert.ok(Math.abs(value - (expected[index] ?? NaN)) <= TOLERANCE, `${name}: ${actual.join(",")}`);
  }

  /** What a hit tells, by attribute. */
  function told(hit: IAutoMovieInspectionPickHit): Record<string, string | number> {
    return Object.fromEntries(hit.attributes.map(({ id, value }) => [id, value]));
  }

  function depths(pick: IAutoMovieInspectionPick): number[] {
    return pick.hits.map((hit: IAutoMovieInspectionPickHit): number => hit.depth);
  }

  /**
   * Through the frame's centre: a transparent pane 2 m away in front of an
   * opaque 1 m box 5 m away, an instanced batch on the ray and one beside it.
   */
  function stage(): { scene: THREE.Scene; wood: THREE.MeshStandardMaterial } {
    const glass: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial({ name: "glass", transparent: true, opacity: 0.4 });
    const wood: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ name: "wood" });
    const opening: THREE.Group = new THREE.Group();
    opening.name = "window";
    const pane: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), glass);
    pane.name = "pane";
    pane.position.set(0, 0, -2);
    opening.add(pane);
    const crate: THREE.Group = new THREE.Group();
    crate.name = "crate";
    const body: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), wood);
    body.name = "body";
    body.position.set(0, 0, -5);
    crate.add(body);
    const near: THREE.InstancedMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), wood, 1);
    near.name = "rocks";
    near.position.set(0, 0, -8);
    const far: THREE.InstancedMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), wood, 1);
    far.name = "pebbles";
    far.position.set(5, 0, -8);
    const scene: THREE.Scene = new THREE.Scene();
    scene.add(opening, crate, near, far);
    scene.updateMatrixWorld(true);
    return { scene, wood };
  }

  test("reports every drawn surface under the point nearest first, each face once", (): void => {
    // The centre lies on the diagonal the box face's two triangles share.
    const { scene } = stage();
    const centre: IAutoMovieInspectionPick = pickInspection({ scene, camera, point: { u: 0.5, v: 0.5 } });
    assert.deepEqual(
      centre.hits.map((hit: IAutoMovieInspectionPickHit) => [hit.path, hit.opaque, told(hit)]),
      [
        ["window/pane", false, { node: "window", material: "glass", "material.type": "MeshBasicMaterial" }],
        ["crate/body", true, { node: "crate", material: "wood", "material.type": "MeshStandardMaterial" }],
      ],
    );
    assert.equal(centre.failures, undefined);
    close(depths(centre), [2, 4.5], "pane then the box's front face");
  });

  test("hands a subject's describer the posed triangle and tells its failure beside the hits", (): void => {
    const { scene } = stage();
    const pick: IAutoMovieInspectionPick = pickInspection({
      scene,
      camera,
      point: { u: 0.5, v: 0.5 },
      describers: [
        {
          id: "size",
          describe: ({ object, corners, vertices }) => {
            if (object.name === "pane") throw new Error("glass has no size");
            assert.equal(corners.length, 9);
            const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = object.geometry.getAttribute("position");
            const first: THREE.Vector3 = new THREE.Vector3().fromBufferAttribute(position, vertices[0]).applyMatrix4(object.matrixWorld);
            close(corners.slice(0, 3), first.toArray(), "the first corner");
            return [{ id: "size", label: "size", value: 1, unit: "m" }];
          },
        },
      ],
    });
    assert.deepEqual(pick.hits.map((hit) => told(hit).size), [undefined, 1]);
    assert.deepEqual(pick.failures, [{ describer: "size", path: "window/pane", message: "glass has no size" }]);
  });

  test("reports a face its material culls only once the material draws both sides", (): void => {
    const { scene, wood } = stage();
    wood.side = THREE.DoubleSide;
    close(depths(pickInspection({ scene, camera, point: { u: 0.5, v: 0.5 } })), [2, 4.5, 5.5], "with the far face");
  });

  test("lists an instanced mesh on the ray as skipped and leaves one off the ray out", (): void => {
    const { scene } = stage();
    assert.deepEqual(pickInspection({ scene, camera, point: { u: 0.5, v: 0.5 } }).skipped, ["rocks"]);
  });

  test("hits a skinned strip where only its posed surface lies and names the dominant bone", (): void => {
    // A 0.2 m by 2 m strip in rows at y = 2, 1 and 0: the top row follows the
    // upper bone, the middle row both bones equally, the bottom the root. With
    // the upper bone moved 0.5 m aside, the strip at height 1.9 is centred
    // 0.475 m aside, and its blended upper weight there is 0.9 + 0.1 * 0.5.
    const geometry: THREE.PlaneGeometry = new THREE.PlaneGeometry(0.2, 2, 1, 2);
    geometry.translate(0, 1, 0);
    geometry.setAttribute(
      "skinIndex",
      new THREE.Uint16BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 4),
    );
    geometry.setAttribute(
      "skinWeight",
      new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 0.5, 0.5, 0, 0, 0.5, 0.5, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4),
    );
    const strip: THREE.SkinnedMesh = new THREE.SkinnedMesh(
      geometry,
      new THREE.MeshBasicMaterial({ name: "skin", side: THREE.DoubleSide }),
    );
    strip.name = "skin";
    const root: THREE.Bone = new THREE.Bone();
    root.name = "root";
    const upper: THREE.Bone = new THREE.Bone();
    upper.name = "upper";
    upper.position.set(0, 1, 0);
    root.add(upper);
    strip.add(root);
    const hero: THREE.Group = new THREE.Group();
    hero.name = "hero";
    hero.position.set(0, -1, -3);
    hero.add(strip);
    const scene: THREE.Scene = new THREE.Scene();
    scene.add(hero);
    scene.updateMatrixWorld(true);
    strip.bind(new THREE.Skeleton([root, upper]));
    upper.position.x += 0.5;
    scene.updateMatrixWorld(true);
    const target: THREE.Vector3 = new THREE.Vector3(0.5, 0.9, -3).project(camera);
    const posed: IAutoMovieInspectionPick = pickInspection({
      scene,
      camera,
      point: { u: (target.x + 1) / 2, v: (1 - target.y) / 2 },
    });
    assert.deepEqual(posed.hits.map((hit: IAutoMovieInspectionPickHit): string => hit.path), ["hero/skin"]);
    const [hit] = posed.hits;
    assert.ok(hit !== undefined);
    assert.equal(told(hit).bone, "upper");
    close([Number(told(hit)["bone.weight"])], [0.95], "the blended weight");
  });
});
