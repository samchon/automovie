import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";
import type { IAutoMovieRenderDrawScene } from "@automovie/render";
import {
  AutoMovieViewerInspector,
  AutoMovieViewerInspectorPlayhead,
  type IAutoMovieViewerInspectorScene,
} from "@automovie/viewer";
import { TestValidator } from "../../../../test/src/support/TestValidator";
import { setImmediate } from "node:timers/promises";
import * as THREE from "three";

import { InspectorMountRecording } from "../../../../test/src/features/internal/InspectorMountRecording";
import { nclose } from "../../../../test/src/support/numeric/nclose";

/**
 * The inspector submits stable inspection camera IDs while drawing each new
 * pose and projection through the applied view.
 *
 * Scenarios:
 *
 * 1. Eight placements of the same moving named view draw through one camera.
 * 2. The named view takes the placed film lens after a lens change.
 * 3. Two fixed orthographic views share a new camera and take their own scale
 *    and up direction. Returning to the named view reuses its perspective
 *    camera, and the film view submits the subject's delivery camera.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the camera identity, motion, projection and delivery-camera cases observed at the renderer.
 * @evidence contracts/development/testing.md#behavioral-verification Mounts a subject through the public inspector, seeks or changes its request, and observes the cameras the paint path submits to the host renderer.
 * @evidence contracts/development/testing.md#independent-expectations A five-metre eye distance and 2:1 raster give horizontal NDC of -seconds / (10 × tan(fov / 2)). The fixed views project a literal world point from their stated world metres per pixel and roll.
 */
export async function test_viewer_inspector_mount_inspector_scene_camera_identity(): Promise<void> {
  const host: InspectorMountRecording.Host = new InspectorMountRecording.Host();
  const playhead: AutoMovieViewerInspectorPlayhead = new AutoMovieViewerInspectorPlayhead();
  const report: InspectorMountRecording.Report =
    new InspectorMountRecording.Report();
  const film: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
  film.position.z = 5;
  const instance: IAutoMovieRenderDrawScene = {
    scene: new THREE.Scene(),
    camera: film,
    width: 100,
    height: 50,
    durationSeconds: 2,
    fps: 30,
    views: {
      track: (seconds: number) => ({
        position: { x: seconds, y: 0, z: 5 },
        target: { x: seconds, y: 0, z: 0 },
      }),
    },
    seek: async (seconds: number): Promise<void> => {
      film.fov = seconds < 1 ? 90 : 60;
      film.updateProjectionMatrix();
    },
    dispose: (): void => {},
  };
  const track: IAutoMovieCapturePlanRequest =
    AutoMovieViewerInspector.readAddress("views=track");
  const mounted: IAutoMovieViewerInspectorScene =
    AutoMovieViewerInspector.mountScene({
      name: "recorded",
      subject: {
        create: async (): Promise<IAutoMovieRenderDrawScene> => instance,
      },
      request: track,
      playhead,
      host,
      report,
    });
  try {
    await setImmediate();
    const renderer: InspectorMountRecording.Renderer = host.renderers[0]!;
    const origin: THREE.Vector3 = new THREE.Vector3();
    for (let index: number = 0; index < 8; ++index) {
      const seconds: number = index / 8;
      playhead.seek(seconds);
      await host.run(index * 16);
      const camera: THREE.Camera = renderer.cameras.at(-1)!;
      TestValidator.predicate(
        "each named-view placement projects from its own position",
        nclose(origin.clone().project(camera).x, -seconds / 10, 1e-9),
      );
    }
    TestValidator.equals("draw submissions", renderer.cameras.length, 8);
    TestValidator.equals(
      "one camera ID across the repeated draws",
      new Set(renderer.cameras.map((camera: THREE.Camera): number => camera.id))
        .size,
      1,
    );
    const perspective: THREE.Camera = renderer.cameras[0]!;
    playhead.seek(1);
    await host.run(128);
    TestValidator.predicate(
      "the same perspective camera takes the changed field of view",
      renderer.cameras.at(-1) === perspective &&
        nclose(origin.clone().project(perspective).x, -Math.sqrt(3) / 10, 1e-9),
    );

    mounted.apply(
      AutoMovieViewerInspector.readAddress("views=0,0,5:0,0,0@ortho=0.1"),
    );
    await host.run(144);
    const ortho: THREE.Camera = renderer.cameras.at(-1)!;
    const point: THREE.Vector3 = new THREE.Vector3(2, 1, 0);
    const first: THREE.Vector3 = point.clone().project(ortho);
    TestValidator.predicate(
      "the fixed orthographic view has its own identity and scale",
      ortho.id !== perspective.id &&
        nclose(first.x, 0.4, 1e-9) &&
        nclose(first.y, 0.4, 1e-9),
    );
    mounted.apply(
      AutoMovieViewerInspector.readAddress(
        "views=0,0,6:0,0,0@ortho=0.2@up=1,0,0",
      ),
    );
    await host.run(160);
    const rolled: THREE.Vector3 = point.clone().project(ortho);
    TestValidator.predicate(
      "the orthographic camera takes the new scale and roll",
      renderer.cameras.at(-1) === ortho &&
        nclose(rolled.x, -0.1, 1e-9) &&
        nclose(rolled.y, 0.4, 1e-9),
    );
    mounted.apply(track);
    await host.run(176);
    TestValidator.predicate(
      "returning to track reuses its camera",
      renderer.cameras.at(-1) === perspective,
    );
    mounted.apply(AutoMovieViewerInspector.readAddress("views=film"));
    await host.run(192);
    TestValidator.predicate(
      "film submits the delivery camera",
      renderer.cameras.at(-1) === film,
    );
    TestValidator.equals("no drawing errors", report.errors, []);
  } finally {
    mounted.dispose();
  }
}
