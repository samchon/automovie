import assert from "node:assert/strict";
import { test } from "vitest";
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, PerspectiveCamera, Scene } from "three";

import { AutoMovieRenderInspectionCamera } from "../../scene/AutoMovieRenderInspectionCamera";
import { HUMANOID_JOINT_SOURCES } from "../render-modes/HUMANOID_JOINT_SOURCES";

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

test("resolves authored performer paths and falls back to the mounted polygon cast", async (): Promise<void> => {
  const scene: Scene = new Scene();
  const camera: PerspectiveCamera = new PerspectiveCamera(90, 1, 0.1, 100);
  const geometry: BoxGeometry = new BoxGeometry(1, 1, 1);
  const material: MeshBasicMaterial = new MeshBasicMaterial();
  const actor: Group = new Group();
  const hidden: Group = new Group();
  const frame: Group = new Group();
  const hero: Mesh = new Mesh(geometry, material);
  const extra: Mesh = new Mesh(geometry, material);
  const blocker: Mesh = new Mesh(geometry, material);
  frame.name = "court";
  actor.name = hidden.name = "actor.player";
  blocker.name = "hoop.post";
  hero.position.z = extra.position.z = -5;
  blocker.position.z = -3;
  actor.add(hero);
  hidden.add(extra);
  hidden.visible = false;
  frame.add(actor, hidden, blocker);
  scene.add(frame);
  HUMANOID_JOINT_SOURCES.set(hero, () => []);
  HUMANOID_JOINT_SOURCES.set(extra, () => []);
  let reads: number = 0;
  let placed: boolean = false;
  try {
    const film = {
      fps: 24, durationSeconds: 1, width: 400, height: 400,
      create: async () => ({ scene, camera, seek: (): void => {}, dispose: (): void => {} }),
    };
    const cast: AutoMovieRenderInspectionCamera.IPrecheckResult =
      await AutoMovieRenderInspectionCamera.precheckFilm("court", film);
    assert.equal(cast.success, false);
    assert.deepEqual(cast.errors.map((error) => [error.path, error.blocker, error.span]), [
      ["court/actor.player#0", "court/hoop.post", [0, 0.5]],
    ]);
    const declared: AutoMovieRenderInspectionCamera.IPrecheckResult =
      await AutoMovieRenderInspectionCamera.precheckFilm("court", {
        ...film,
        create: async () => ({
          ...await film.create(),
          seek: (): void => { placed = true; },
          humanPerformance: () => {
            assert.equal(placed, true);
            ++reads;
            return { paths: { hero: "court/actor.player#0", extra: "court/actor.player#1", missing: "court/actor.missing" } };
          },
        }),
      });
    assert.equal(reads, 1);
    assert.deepEqual(declared.data.observations.map(({ subject, result }) => [subject, result.framing]), [
      ["court/actor.player#0", "possible"], ["court/actor.missing", "unavailable"],
      ["court/actor.player#0", "possible"], ["court/actor.missing", "unavailable"],
    ]);
    assert.deepEqual(declared.warnings?.map(({ path }) => path), ["court/actor.missing", "court/actor.missing"]);
  } finally {
    geometry.dispose();
    material.dispose();
  }
});
