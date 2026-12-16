import { nclose } from "@automovie/config";
import type { IAutoMovieDetailedMeshRayCaster, IAutoMovieMeshRayHit } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import type { IInspectionSurface } from "../collision-inspection/IInspectionSurface";
import { snapshotInspectionSurfaces } from "../collision-inspection/snapshotInspectionSurfaces";
import type { IInspectionFrameRay } from "./IInspectionFrameRay";
import { frameInspectionRay } from "./frameInspectionRay";
import { pickInspection } from "./pickInspection";
import { pickSurfaceHits } from "./pickSurfaceHits";

/** The original per-mesh picker repeated nearest until every hit was excluded. */
function reference(surface: IInspectionSurface, ray: IInspectionFrameRay): number[] {
  const excludedTriangles = new Set<number>();
  const result: number[] = [];
  let previous: number | null = null;
  for (;;) {
    const hit: IAutoMovieMeshRayHit | null = surface.caster.nearestHit(
      ray.origin, ray.direction, ray.travel, 0, { excludedTriangles },
    );
    if (hit === null) return result;
    excludedTriangles.add(hit.triangle);
    if (!isInspectionTriangleDrawn(surface, hit.triangle, ray.direction)) continue;
    if (previous !== null && hit.distance - previous <= 32 * Number.EPSILON * Math.max(1, hit.distance))
      continue;
    previous = hit.distance;
    result.push(hit.triangle);
  }
}

test("enumerates each admitted mesh once and agrees with the exclusion picker", (): void => {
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
      const expected = reference(surface, ray);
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
      assert.deepEqual(hits.map((hit) => hit.triangle), expected);
      assert.deepEqual(expected, [1, 2, 3]);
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

/**
 * Whether a triangle the ray along `direction` hits is drawn from that side.
 *
 * Three culls by the side a triangle shows: a `FrontSide` material draws a
 * triangle whose corners wind counter-clockwise on screen, a `BackSide` one
 * the others, and a `DoubleSide` one both. A world matrix that mirrors swaps
 * the two, as three swaps its front face for it. The screen winding is the
 * sign of the world normal against the ray, for perspective and orthographic
 * cameras alike.
 */
function isInspectionTriangleDrawn(
  surface: IInspectionSurface,
  triangle: number,
  direction: readonly number[],
): boolean {
  const side: THREE.Side = surface.materials[triangle]!.side;
  if (side === THREE.DoubleSide) return true;
  const p: readonly number[] = surface.positions;
  const at: number = triangle * 9;
  const ux: number = p[at + 3]! - p[at]!;
  const uy: number = p[at + 4]! - p[at + 1]!;
  const uz: number = p[at + 5]! - p[at + 2]!;
  const vx: number = p[at + 6]! - p[at]!;
  const vy: number = p[at + 7]! - p[at + 1]!;
  const vz: number = p[at + 8]! - p[at + 2]!;
  const facing: number =
    (uy * vz - uz * vy) * direction[0]! +
    (uz * vx - ux * vz) * direction[1]! +
    (ux * vy - uy * vx) * direction[2]!;
  const front: boolean = facing < 0 !== surface.mirrored;
  return side === THREE.FrontSide ? front : !front;
}
