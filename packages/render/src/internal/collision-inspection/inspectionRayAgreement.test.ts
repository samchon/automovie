import { AutoMovieGeometryMeshRayQueryOperations } from "@automovie/geometry";
import { nclose } from "@automovie/config";
import type { IAutoMovieDetailedMeshRayCaster, IAutoMovieInspectionRayHit } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { IInspectionRayMaterial } from "./IInspectionRayMaterial";
import type { IInspectionRaySurface } from "./IInspectionRaySurface";
import { bindInspectionRayQuery } from "./bindInspectionRayQuery";
import { inspectionRayOptions } from "./inspectionRayOptions";

const SIDES: readonly THREE.Side[] = [THREE.FrontSide, THREE.BackSide, THREE.DoubleSide];

/** Six rigid panes across z, added far to near, with each side and a mirror. */
function layeredScene(): THREE.Scene {
  const scene: THREE.Scene = new THREE.Scene();
  for (let k: number = 5; k >= 0; --k) {
    const pane: THREE.Mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(4, 4, 2, 2),
      new THREE.MeshBasicMaterial({ side: SIDES[k % 3] }),
    );
    pane.name = `pane${k}`;
    pane.position.set(0.1 * k, -0.05 * k, k - 2.5);
    pane.rotation.set(0.1 * k, -0.07 * k, 0);
    if (k % 2 === 1) pane.scale.x = -1;
    scene.add(pane);
  }
  scene.updateMatrixWorld();
  return scene;
}

test("nearest and blocked agree with the ordered hits and with Three's raycaster across meshes", (): void => {
  const scene: THREE.Scene = layeredScene();
  const prepared = AutoMovieRenderInspection.prepareRayQuery({
    scene, camera: new THREE.PerspectiveCamera(), triangleBudget: 48, opaqueOnly: false,
  });
  assert.ok(prepared.success);
  const query: AutoMovieRenderInspection.IRayQuery = prepared.value;
  assert.equal(query.triangles, 48);
  const raycaster: THREE.Raycaster = new THREE.Raycaster();
  let crossings: number = 0;
  for (const z of [-6, 6])
    for (const [x, y] of [[0.3, 0.2], [-0.7, 0.45], [1.1, -0.9], [0, 0]]) {
      const origin: number[] = [x, y, z];
      const direction: number[] = [0.03 * x, -0.02 * y, -z];
      const unit: THREE.Vector3 = new THREE.Vector3(...direction).normalize();
      for (const maximum of [Infinity, Math.abs(z)]) {
        const all: IAutoMovieInspectionRayHit[] = query.all(origin, direction, maximum);
        const nearest: IAutoMovieInspectionRayHit | null = query.nearest(origin, direction, maximum);
        assert.deepEqual(nearest, all[0] ?? null);
        assert.equal(query.blocked(origin, direction, maximum), all.length > 0);
        for (let i: number = 1; i < all.length; ++i)
          assert.ok(all[i - 1]!.distance <= all[i]!.distance);
        raycaster.set(new THREE.Vector3(...origin), unit);
        raycaster.far = maximum;
        const reference: THREE.Intersection[] = raycaster.intersectObjects(scene.children, false);
        // Three keeps every drawn side once per pane; a grid diagonal can add a twin.
        const panes: string[] = [...new Set(reference.map((hit) => hit.object.name))];
        assert.deepEqual([...new Set(all.map((hit) => hit.path))], panes);
        if (reference.length === 0) continue;
        crossings += all.length;
        assert.ok(nearest && nclose(nearest.distance, reference[0]!.distance, 1e-12));
        assert.ok(nclose(nearest.point.x, reference[0]!.point.x, 1e-12));
        assert.ok(nclose(nearest.point.z, reference[0]!.point.z, 1e-12));
      }
    }
  assert.ok(crossings > 0);
});

test("a minimum past the nearest hit yields the next ordered hit and a shorter maximum is clear", (): void => {
  const scene: THREE.Scene = layeredScene();
  const prepared = AutoMovieRenderInspection.prepareRayQuery({
    scene, camera: new THREE.PerspectiveCamera(), triangleBudget: 48, opaqueOnly: false,
  });
  assert.ok(prepared.success);
  const query: AutoMovieRenderInspection.IRayQuery = prepared.value;
  const origin: number[] = [0.2, 0.1, -6];
  const nearest: IAutoMovieInspectionRayHit | null = query.nearest(origin, [0, 0, 1], Infinity);
  assert.ok(nearest);
  // The minimum travel past the nearest hit returns the next ordered hit.
  const all: IAutoMovieInspectionRayHit[] = query.all(origin, [0, 0, 1], Infinity);
  const next: IAutoMovieInspectionRayHit | undefined = all.find((hit) => hit.distance > nearest.distance);
  assert.deepEqual(query.nearest(origin, [0, 0, 1], Infinity, nearest.distance * (1 + 1e-12)), next ?? null);
  assert.equal(query.blocked(origin, [0, 0, 1], nearest.distance * (1 - 1e-12)), false);
});

interface ICountedPane {
  surface: IInspectionRaySurface;
  calls: { nearestDetailed: number; allHits: number; blocked: number };
}

/** A double-sided unit square at height z, its caster wrapped to count each read. */
function countedPane(path: string, x: number, y: number, z: number): ICountedPane {
  const positions: number[] = [x, y, z, x + 1, y, z, x + 1, y + 1, z, x, y, z, x + 1, y + 1, z, x, y + 1, z];
  const caster: IAutoMovieDetailedMeshRayCaster = AutoMovieGeometryMeshRayQueryOperations.createMeshRayCaster({
    positions, indices: null, normals: null, uvs: null, skin: null,
  });
  const calls = { nearestDetailed: 0, allHits: 0, blocked: 0 };
  const counted: IAutoMovieDetailedMeshRayCaster = {
    ...caster,
    nearestDetailed: (...args: Parameters<IAutoMovieDetailedMeshRayCaster["nearestDetailed"]>) => {
      ++calls.nearestDetailed;
      return caster.nearestDetailed(...args);
    },
    allHits: (...args: Parameters<IAutoMovieDetailedMeshRayCaster["allHits"]>) => {
      ++calls.allHits;
      return caster.allHits(...args);
    },
    blocked: (...args: Parameters<IAutoMovieDetailedMeshRayCaster["blocked"]>) => {
      ++calls.blocked;
      return caster.blocked(...args);
    },
  };
  const materials: IInspectionRayMaterial[] = [0, 1].map((): IInspectionRayMaterial => ({
    side: THREE.DoubleSide, name: null, type: "MeshBasicMaterial", opaque: true,
  }));
  return {
    calls,
    surface: {
      path, node: path, positions, vertices: [0, 1, 2, 0, 2, 3], caster: counted, materials,
      options: inspectionRayOptions(materials, false),
    },
  };
}

test("world queries read only the panes the ray reaches and stop nearest at the first hit", (): void => {
  // Five panes stacked on the ray at z = 1..5 in shuffled order, among 40 panes
  // beside it; a coincident pair at z = 7 tests the path tie.
  const stacked: ICountedPane[] = [3, 1, 5, 2, 4].map((z: number): ICountedPane => countedPane(`s${z}`, 0, 0, z));
  const aside: ICountedPane[] = Array.from({ length: 40 }, (_: unknown, k: number): ICountedPane =>
    countedPane(`x${k}`, 2 + (k % 8) * 1.5, (Math.floor(k / 8) - 2) * 1.5, k % 7));
  const tied: ICountedPane[] = [countedPane("tie-b", 0, 0, 7), countedPane("tie-a", 0, 0, 7)];
  const panes: ICountedPane[] = [...aside.slice(0, 20), ...stacked, ...tied, ...aside.slice(20)];
  const query: AutoMovieRenderInspection.IRayQuery = bindInspectionRayQuery(
    panes.map((pane: ICountedPane): IInspectionRaySurface => pane.surface), 2 * panes.length, [],
  );
  function reads(): number[] {
    const total: number[] = [0, 0, 0];
    for (const { calls } of panes) {
      total[0]! += calls.nearestDetailed;
      total[1]! += calls.allHits;
      total[2]! += calls.blocked;
      calls.nearestDetailed = 0;
      calls.allHits = 0;
      calls.blocked = 0;
    }
    return total;
  }
  for (const [origin, direction, first] of [
    [[0.5, 0.25, 0], [0, 0, 2], "s1"],
    [[0.5, 0.25, 6], [0, 0, -1], "s5"],
  ] as const) {
    reads();
    const nearest: IAutoMovieInspectionRayHit | null = query.nearest(origin, direction, 6);
    assert.equal(nearest?.path, first);
    assert.ok(nearest && nclose(nearest.distance, 1, 1e-15));
    // Every other stacked box starts at least a metre beyond the first hit.
    assert.deepEqual(reads(), [1, 0, 0]);
    assert.equal(query.blocked(origin, direction, 6), true);
    assert.deepEqual(reads(), [0, 0, 1]);
    const all: IAutoMovieInspectionRayHit[] = query.all(origin, direction, 6);
    assert.deepEqual(reads(), [0, 5, 0]);
    // (0.5, 0.25) lies below each pane's diagonal, so each pane hits once.
    assert.equal(all.length, 5);
    assert.deepEqual([...new Set(all.map((hit) => hit.path))], direction[2] > 0
      ? ["s1", "s2", "s3", "s4", "s5"] : ["s5", "s4", "s3", "s2", "s1"]);
    assert.equal(query.blocked(origin, direction, 0.5), false);
    assert.deepEqual(reads(), [0, 0, 0]);
  }
  // Below the stack, the coincident pair at z = 7 needs both reads and the
  // code-unit path order decides.
  reads();
  const tie: IAutoMovieInspectionRayHit | null = query.nearest([0.5, 0.25, 8], [0, 0, -1], 1);
  assert.equal(tie?.path, "tie-a");
  assert.deepEqual(reads(), [2, 0, 0]);
  // A ray beside every pane reads no surface at all.
  assert.equal(query.nearest([30, 30, 0], [0, 0, 1], Infinity), null);
  assert.deepEqual(query.all([30, 30, 0], [0, 0, 1], Infinity), []);
  assert.equal(query.blocked([30, 30, 0], [0, 0, 1], Infinity), false);
  assert.deepEqual(reads(), [0, 0, 0]);
});
