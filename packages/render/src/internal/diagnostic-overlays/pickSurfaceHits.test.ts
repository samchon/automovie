import { nclose } from "@automovie/config";
import type { IAutoMovieDetailedMeshRayCaster } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { snapshotInspectionSurfaces } from "../collision-inspection/snapshotInspectionSurfaces";
import { frameInspectionRay } from "./frameInspectionRay";
import { pickInspection } from "./pickInspection";
import { pickSurfaceHits } from "./pickSurfaceHits";

test("lists the drawn triangles of each admitted mesh in one search, one of two that lie together", (): void => {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(
    [-2, -2, -3, -4, -4].flatMap((z: number): number[] => [-5, -3, z, 5, -3, z, 0, 6, z]), 3,
  ));
  geometry.addGroup(0, 3, 0);
  geometry.addGroup(3, 6, 1);
  geometry.addGroup(9, 6, 2);
  const shell = new THREE.Mesh(geometry, [
    new THREE.MeshBasicMaterial({ side: THREE.BackSide }),
    new THREE.MeshBasicMaterial({ transparent: true, name: "pane" }),
    new THREE.MeshBasicMaterial({ alphaTest: 0.5, name: "mask" }),
  ]);
  shell.scale.x = -1;
  const scene = new THREE.Scene();
  const hidden = shell.clone();
  hidden.layers.set(2);
  const other = shell.clone();
  shell.name = "z";
  other.name = "a";
  scene.add(shell, hidden, other);
  for (const camera of [
    new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10),
    new THREE.PerspectiveCamera(60, 1, 0.1, 10),
  ]) {
    const snapshot = snapshotInspectionSurfaces({
      scene, camera, query: { type: "budget", triangleBudget: 10 }, opaqueOnly: false,
    });
    assert.ok(snapshot.success);
    assert.equal(snapshot.value.surfaces.length, 2);
    const ray = frameInspectionRay(camera, 0.25, 0.125);
    assert.ok(ray);
    for (const surface of snapshot.value.surfaces) {
      let traversals: number = 0;
      const caster: IAutoMovieDetailedMeshRayCaster = {
        ...surface.caster,
        allHits: (...args: Parameters<IAutoMovieDetailedMeshRayCaster["allHits"]>) => {
          ++traversals;
          assert.equal(args[4]?.excludedTriangles, undefined);
          return surface.caster.allHits(...args);
        },
        nearestHit: () => assert.fail("unexpected exclusion loop"),
      };
      const hits = pickSurfaceHits({ ...surface, caster }, ray);
      assert.equal(traversals, 1);
      // The mirrored back side of triangle 0 is not drawn, and 4 lies in 3.
      assert.deepEqual(hits.map((hit) => hit.triangle), [1, 2, 3]);
    }
    const pick = pickInspection({ scene, camera, point: { u: 0.625, v: 0.4375 } });
    assert.deepEqual(pick.hits.map((hit) => hit.path), ["a", "z", "a", "z", "a", "z"]);
    assert.deepEqual(pick.hits.map((hit) => hit.opaque), [false, false, false, false, true, true]);
    pick.hits.forEach((hit, index): void => {
      assert.ok(nclose(hit.depth, 2 + Math.floor(index / 2), 1e-13));
    });
  }
});

test("a rejected rigid box never samples triangle vertices", (): void => {
  class Offscreen extends THREE.Mesh {
    public override getVertexPosition(): never {
      return assert.fail("queried a mesh outside the ray");
    }
  }
  const mesh = new Offscreen(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  mesh.position.set(10, 0, -2);
  const pick = pickInspection({
    scene: new THREE.Scene().add(mesh),
    camera: new THREE.PerspectiveCamera(),
    point: { u: 0.5, v: 0.5 },
  });
  assert.deepEqual(pick.hits, []);
});