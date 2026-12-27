import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieCameraInspection } from "@automovie/interface";
import { AutoMovieRenderInspectionCamera } from "../../index";
import {
  BoxGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
} from "three";

import { nclose, ulps } from "@automovie/config";

/** A unit box 5 m before a square 90 degree camera that sees from 1 to 20 m. */
interface IStage {
  scene: Scene;
  camera: PerspectiveCamera;
  target: Mesh;
  observe(triangleBudget?: number): IAutoMovieCameraInspection.IResult;
}

function stage(): IStage {
  const scene: Scene = new Scene();
  const camera: PerspectiveCamera = new PerspectiveCamera(90, 1, 1, 20);
  const target: Mesh = new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial());
  target.position.set(0, 0, -5);
  scene.add(target);
  return {
    scene,
    camera,
    target,
    observe: (triangleBudget: number = 0): IAutoMovieCameraInspection.IResult =>
      AutoMovieRenderInspectionCamera.observe({ scene, camera, target, triangleBudget }),
  };
}

/** A thin wall of 2 x 2 m that hides the whole target from z = -3. */
function wallAt(z: number, material: MeshBasicMaterial): Mesh {
  const wall: Mesh = new Mesh(new BoxGeometry(1, 1, 1), material);
  wall.position.set(0, 0, z);
  wall.scale.set(2, 2, 0.1);
  return wall;
}

function samplesOf({ occlusion }: IAutoMovieCameraInspection.IResult): IAutoMovieCameraInspection.IWitnesses {
  assert.ok(occlusion.status === "witnesses", occlusion.status);
  return occlusion.samples;
}

describe("observeInspectionCamera", (): void => {
  test("grades a box by the sides of the delivered frame", (): void => {
    const { camera, target, observe }: IStage = stage();
    // The right side of the frame runs through x = -z, so the box from 5.5 on only touches it.
    for (const [x, framing] of [
      [3.5, "possible"],
      [5, "crosses-side"],
      [6, "crosses-side"],
      [6.5, "outside"],
    ] as const) {
      target.position.x = x;
      assert.equal(observe().framing, framing, `x = ${x}`);
    }
    target.position.x = 7;
    camera.aspect = 2;
    camera.updateProjectionMatrix();
    assert.equal(observe().framing, "possible");
    // The left half of the wide gate ends at x = 0.
    camera.setViewOffset(200, 100, 0, 0, 100, 100);
    assert.equal(observe().framing, "outside");
  });

  test("tells a box before the near plane from one past the far plane", (): void => {
    const { target, observe }: IStage = stage();
    for (const [z, framing] of [
      [-0.25, "before-near"],
      [-1, "possible"],
      [-22, "past-far"],
    ] as const) {
      target.position.z = z;
      assert.equal(observe().framing, framing, `z = ${z}`);
    }
  });

  test("has no framing for a target that is not displayed or a camera without a picture", (): void => {
    const hidden: IStage = stage();
    const group: Group = new Group();
    hidden.scene.add(group);
    group.add(hidden.target);
    assert.equal(hidden.observe().framing, "possible");
    group.visible = false;
    assert.equal(hidden.observe().framing, "unavailable");

    const loose: IStage = stage();
    loose.target.removeFromParent();
    assert.equal(loose.observe().framing, "unavailable");

    const flat: IStage = stage();
    flat.camera.projectionMatrix.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    assert.equal(flat.observe().framing, "unavailable");
  });

  test("refuses to count placed pixels without a renderer that draws them", (): void => {
    const { scene, camera, target }: IStage = stage();
    const pixels = AutoMovieRenderInspectionCamera.measurePlacedPixels(
      { scene, camera, width: 80, height: 60, mode: "viewer", time: { filmTime: 0 } },
      target,
    );
    assert.ok(!pixels.success && pixels.value === null);
    assert.equal(pixels.errors[0]?.path, "$input.sample.auditRaster");
    assert.equal(pixels.errors[0]?.reason, "Native placed pixels require a capture or delivery renderer audit.");
  });

  test("finds every ray to the target blocked by an opaque wall, and measures nothing one triangle short", (): void => {
    const { scene, observe }: IStage = stage();
    scene.add(wallAt(-3, new MeshBasicMaterial()));
    const { blocked, clear, blocker }: IAutoMovieCameraInspection.IWitnesses = samplesOf(observe(24));
    assert.deepEqual([blocked, clear], [9, 0]);
    assert.ok(nclose(blocker!.z, -2.95, ulps(4, 2, "single")), `${blocker!.z}`);
    assert.equal(observe(23).occlusion.status, "unmeasured");
  });

  test("names the closest blocker on the camera's layers", (): void => {
    const { scene, observe }: IStage = stage();
    const near: Mesh = wallAt(-3, new MeshBasicMaterial());
    scene.add(wallAt(-4, new MeshBasicMaterial()), near);
    for (const [layer, z] of [
      [0, -2.95],
      [1, -3.95],
    ] as const) {
      near.layers.set(layer);
      const { blocked, blocker }: IAutoMovieCameraInspection.IWitnesses = samplesOf(observe(36));
      assert.equal(blocked, 9);
      assert.ok(nclose(blocker!.z, z, ulps(4, 2, "single")), `layer ${layer}: ${blocker!.z}`);
    }
  });

  test("takes no witness from a wall that lies in the target's own face", (): void => {
    const { scene, observe }: IStage = stage();
    scene.add(wallAt(-4.55, new MeshBasicMaterial()));
    assert.equal(observe(24).occlusion.status, "unmeasured");
  });

  test("leaves the rays through a pierced wall uncertain and the rays beside it clear", (): void => {
    const { scene, observe }: IStage = stage();
    const material: MeshBasicMaterial = new MeshBasicMaterial();
    const wall: Mesh = wallAt(-3, material);
    wall.position.x = -1.05;
    scene.add(wall);
    const solid: IAutoMovieCameraInspection.IWitnesses = samplesOf(observe(24));
    assert.ok(solid.blocked > 0, `${solid.blocked} blocked`);
    assert.ok(solid.clear > 0, `${solid.clear} clear`);
    // Where the holes of a surface are is unknown, but not that a ray passes its box.
    material.alphaTest = 0.5;
    const pierced: IAutoMovieCameraInspection.IWitnesses = samplesOf(observe(24));
    assert.deepEqual(
      [pierced.blocked, pierced.clear, pierced.uncertain],
      [0, solid.clear, solid.blocked],
    );
  });
});
