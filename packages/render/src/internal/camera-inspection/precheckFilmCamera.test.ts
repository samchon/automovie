import { nclose } from "@automovie/config";
import type { IAutoMovieCameraError, IAutoMovieResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, PerspectiveCamera, Scene } from "three";
import { test } from "vitest";

import { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";

/** A frame rate of zero refuses the check itself, after the production was made. */
test("reports the refused check before a failure to release its production", async (): Promise<void> => {
  const kept: Error = new Error("production kept a resource");
  async function refuse(dispose: () => void): Promise<unknown> {
    return AutoMovieRenderInspectionCamera.precheckFilm("still", {
      fps: 0, durationSeconds: 1, width: 320, height: 160,
      create: async () => ({
        scene: new Scene(), camera: new PerspectiveCamera(),
        seek: (): void => {}, dispose,
      }),
    }).then(
      (): never => assert.fail("a frame rate of zero was checked"),
      (error: unknown): unknown => error,
    );
  }
  let released: number = 0;
  const alone: unknown = await refuse((): void => { ++released; });
  assert.ok(alone instanceof RangeError);
  assert.equal(released, 1);
  const both: unknown = await refuse((): void => { throw kept; });
  assert.ok(both instanceof AggregateError);
  assert.deepEqual(both.errors.map(String), [String(alone), String(kept)]);
});

/** A focus reader can use world transforms and the output clock before any ray runs. */
test("settles actor and camera parents before resolving focus on and between delivery frames", async (): Promise<void> => {
  const scene: Scene = new Scene();
  const camera: PerspectiveCamera = new PerspectiveCamera(90, 1, 0.1, 100);
  const rig: Group = new Group();
  const geometry: BoxGeometry = new BoxGeometry();
  const material: MeshBasicMaterial = new MeshBasicMaterial();
  const actor: Mesh = new Mesh(geometry, material);
  actor.position.z = -5;
  rig.add(actor, camera);
  scene.add(rig);
  const frames: (number | undefined)[] = [];
  const actorX: number[] = [];
  const cameraX: number[] = [];
  try {
    const report: IAutoMovieResult<AutoMovieRenderInspectionCamera.IPrecheckReport, IAutoMovieCameraError> =
      await AutoMovieRenderInspectionCamera.precheckFilm("pan", {
        fps: 2, durationSeconds: 1, width: 320, height: 160,
        create: async () => ({
          scene, camera,
          seek: (seconds: number): void => { rig.position.x = 4 + 4 * seconds; },
          inspectionCamera: ({ time }) => {
            frames.push(time.outputFrame);
            actorX.push(actor.matrixWorld.elements[12]);
            cameraX.push(camera.matrixWorld.elements[12]);
            return { targets: [{ path: "actor", target: actor }] };
          },
          dispose: (): void => {},
        }),
      }, { rate: 4 });
    // Quarter seconds and these translation-only matrices are exact in binary.
    for (const positions of [actorX, cameraX])
      assert.ok(positions.every((x: number, i: number): boolean => nclose(x, 4 + i, 0)), positions.join(", "));
    assert.deepEqual(frames, [0, undefined, 1, undefined]);
    assert.ok(report.success);
    assert.equal(report.value.observations.length, 4);
    for (const { screenBox } of report.value.observations) {
      // The nearest box face at 4.5 m spans 1 m. A 90° vertical field and
      // 2:1 raster give a horizontal half-extent of 9 m at that depth.
      assert.ok(screenBox !== undefined);
      assert.ok(nclose(screenBox.maxX, 1 / 18, 16 * Number.EPSILON));
    }
  } finally {
    geometry.dispose();
    material.dispose();
  }
});
