import assert from "node:assert/strict";
import { test } from "vitest";
import { BoxGeometry, Mesh, MeshBasicMaterial, PerspectiveCamera, Scene } from "three";

import { AutoMovieRenderInspectionCamera } from "../../scene/AutoMovieRenderInspectionCamera";

test("reads opaque blockers and side clipping through the mounted film without a renderer", async (): Promise<void> => {
  const scene: Scene = new Scene();
  const material: MeshBasicMaterial = new MeshBasicMaterial();
  const box: BoxGeometry = new BoxGeometry(1, 1, 1);
  const hero: Mesh = new Mesh(box, material);
  const pillar: Mesh = new Mesh(box, material);
  hero.name = "actor.hero";
  hero.position.z = -5;
  pillar.name = "pillar";
  pillar.position.z = -3;
  scene.add(hero, pillar);
  const camera: PerspectiveCamera = new PerspectiveCamera(90, 1, 0.1, 100);
  let disposed: boolean = false;
  try {
    const result: AutoMovieRenderInspectionCamera.IPrecheckResult =
      await AutoMovieRenderInspectionCamera.precheckFilm("wide", {
        fps: 24, durationSeconds: 2.5, width: 400, height: 400,
        create: async () => ({
          scene, camera,
          seek: (filmTime: number): void => {
            pillar.visible = filmTime <= 0.5 || filmTime === 2;
            hero.position.y = filmTime === 1 ? 4.8 : 0;
          },
          inspectionCamera: () => ({ targets: [{ path: "actor.hero", target: hero }] }),
          dispose: (): void => { disposed = true; },
        }),
      });
    assert.equal(disposed, true);
    assert.equal(result.success, false);
    assert.deepEqual(result.errors.map((error) => [error.kind, error.blocker, error.occludedShare, error.span]), [
      ["occlusion", "pillar", 1, [0, 0.5]],
      ["occlusion", "pillar", 1, [2, 2]],
    ]);
    assert.deepEqual(result.warnings?.map((warning) => [warning.kind, warning.location?.filmTime]), [["clipped", 1]]);
    assert.ok(result.warnings?.[0]?.screenBox !== undefined && result.warnings[0].screenBox.maxY > 1);
    assert.equal(result.data.observations[3]?.result.framing, "possible");
    assert.equal(result.data.observations[3]?.result.occlusion.status, "witnesses");
  } finally {
    box.dispose();
    material.dispose();
  }
});
