import type {
  IAutoMovieInspectionPick,
  IAutoMovieInspectionPickHit,
} from "@automovie/interface";
import {
  AutoMovieRenderInspection,
  AutoMovieRenderInspectionCamera,
} from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

import { InspectionScene } from "../../../../tooling/test-runner/src/support/render/InspectionScene";

/**
 * A small indexed draw range of a large vertex attribute uses only its posed corners.
 *
 * Scenarios:
 *
 * 1. Two indexed quads within the range share vertices within each material.
 *    Only those eight source vertices are posed and picked at their two depths.
 * 2. A near-surface budget excludes the glass quad. A budget of one triangle
 *    refuses before posing, and a budget of two measures the whole opaque quad.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies the draw range, reused vertices, materials, depths and budget boundaries.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public pick and near-surface audit with one typed indexed mesh and its own posed vertex reader.
 * @evidence contracts/development/testing.md#independent-expectations A perspective camera at the origin sees the two quads at their authored negative Z depths. The index groups identify the eight unique posed corners and the two opaque triangles independently of inspection storage.
 */
export function test_render_scene_inspection_pick_sparse_vertices(): void {
  const count: number = 131_072;
  const glassStart: number = 65_536;
  const wallStart: number = 100_000;
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  const positions: Float32Array = new Float32Array(count * 3);
  function quad(start: number, z: number): void {
    positions.set([-1, -1, z, 1, -1, z, -1, 1, z, 1, 1, z], start * 3);
  }
  function indexedQuad(start: number): number[] {
    return [start, start + 1, start + 2, start + 1, start + 3, start + 2];
  }
  quad(0, -0.125);
  quad(glassStart, -0.25);
  quad(wallStart, -0.5);
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const outside: number[] = [0, 1, 2];
  geometry.setIndex(
    new THREE.Uint32BufferAttribute(
      [
        ...outside,
        ...indexedQuad(glassStart),
        ...indexedQuad(wallStart),
        ...outside,
      ],
      1,
    ),
  );
  geometry.addGroup(0, 3, 2);
  geometry.addGroup(3, 6, 0);
  geometry.addGroup(9, 6, 1);
  geometry.addGroup(15, 3, 2);
  geometry.setDrawRange(3, 12);

  const mesh: DrawRangeMesh = new DrawRangeMesh(geometry, [
    new THREE.MeshBasicMaterial({ name: "glass", transparent: true }),
    new THREE.MeshBasicMaterial({ name: "wall" }),
    new THREE.MeshBasicMaterial({ name: "outside range" }),
  ]);
  mesh.name = "panels";
  const scene: THREE.Scene = InspectionScene.scene(mesh);
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
    60,
    1,
    0.1,
    10,
  );
  const pick: IAutoMovieInspectionPick = AutoMovieRenderInspection.pick({
    scene,
    camera,
    point: { u: 0.4, v: 0.6 },
  });
  TestValidator.equals(
    "only drawn materials are picked in depth order",
    pick.hits.map(
      (hit: IAutoMovieInspectionPickHit): [string | null, boolean] => [
        hit.material,
        hit.opaque,
      ],
    ),
    [
      ["glass", false],
      ["wall", true],
    ],
  );
  InspectionScene.close(
    "picked depths",
    pick.hits.map((hit: IAutoMovieInspectionPickHit): number => hit.depth),
    [0.25, 0.5],
  );
  TestValidator.equals("each drawn source vertex is posed once", mesh.reads, [
    glassStart,
    glassStart + 1,
    glassStart + 2,
    glassStart + 3,
    wallStart,
    wallStart + 1,
    wallStart + 2,
    wallStart + 3,
  ]);

  function measure(
    triangleBudget: number,
  ): AutoMovieRenderInspectionCamera.INearSurfaceResult {
    return AutoMovieRenderInspectionCamera.measureNearSurface({
      scene,
      camera,
      subjects: [],
      distance: 1,
      triangleBudget,
    });
  }
  mesh.reads.length = 0;
  TestValidator.equals("insufficient opaque budget refuses", measure(1), {
    success: false,
    reason: "Reading the posed surfaces needs more than 1 triangles.",
  });
  TestValidator.equals("budget refusal poses no vertices", mesh.reads, []);
  const near: AutoMovieRenderInspectionCamera.INearSurfaceResult = measure(2);
  if (!near.success) throw new Error(near.reason);
  TestValidator.equals(
    "only the two opaque triangles cover the frame",
    [near.value.triangles, near.value.fraction],
    [2, 1],
  );
  TestValidator.equals("opaque audit poses only the wall", mesh.reads, [
    wallStart,
    wallStart + 1,
    wallStart + 2,
    wallStart + 3,
  ]);
}

class DrawRangeMesh extends THREE.Mesh {
  public readonly reads: number[] = [];

  public override getVertexPosition(
    index: number,
    target: THREE.Vector3,
  ): THREE.Vector3 {
    this.reads.push(index);
    return super.getVertexPosition(index, target);
  }
}
