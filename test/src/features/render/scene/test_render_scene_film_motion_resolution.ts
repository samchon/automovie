import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import {
  AutoMovieRenderFilm,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderFilmProduction,
} from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

/**
 * A film capture subdivides the motion between two output frames to quarters
 * of a frame, and states the interval it leaves unproven instead of reading it
 * as clear.
 *
 * Scenarios:
 *
 * 1. A 0.2 m box crossing a 2 mm plate between the frames at 0.9 s and 1 s of a
 *    10 fps film, too fast for any quarter-frame instant to place it on the
 *    plate (its centre at 3.7, 2.2, 0.7, -0.8 and -2.3 m), gives no finding and
 *    a deferred `motion-subdivision-limit` coverage row.
 * 2. The same box crossing slowly enough that the half-frame instant places it
 *    on the plate (its centre at 0 m at 0.95 s) gives a sweep finding there and
 *    no deferred row.
 */
export async function test_render_scene_film_motion_resolution(): Promise<void> {
  const fast: IAutoMovieInspectionDiagnostics = await capture(3.7, -2.3);
  TestValidator.equals(
    "a crossing finer than a quarter frame is not read as clear",
    [sweeps(fast).length, deferred(fast)],
    [0, true],
  );
  const slow: IAutoMovieInspectionDiagnostics = await capture(0.75, -0.75);
  TestValidator.equals(
    "a crossing a quarter-frame instant shows is found there",
    [
      sweeps(slow).map(
        (finding: IAutoMovieInspectionDiagnostics.IFinding): number =>
          Math.round((finding.witness.time?.filmSeconds ?? NaN) * 1000),
      ),
      deferred(slow),
    ],
    [[950], false],
  );
}

/*
 * Capture the frame at 1 s of a 10 fps film whose box runs from `start` to `end`
 * metres along X over the frame interval from 0.9 s, past a 2 mm plate at 0.
 */
async function capture(
  start: number,
  end: number,
): Promise<IAutoMovieInspectionDiagnostics> {
  const stage: THREE.Scene = new THREE.Scene();
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  const plate: THREE.Mesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.002, 1, 1),
    material,
  );
  plate.name = "plate";
  const mover: THREE.Mesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.2, 0.2),
    material,
  );
  mover.name = "mover";
  stage.add(plate, mover);
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
    50,
    1,
    0.1,
    100,
  );
  camera.position.set(0, 0, 10);
  function place(seconds: number): void {
    const share: number = Math.min(1, Math.max(0, (seconds - 0.9) / 0.1));
    mover.position.x = start + (end - start) * share;
    stage.updateMatrixWorld(true);
  }
  const draw: IAutoMovieRenderDrawScene = await AutoMovieRenderFilm.subject(
    "resolution",
    {
      durationSeconds: 1,
      fps: 10,
      width: 64,
      height: 64,
      create: async (): Promise<IAutoMovieRenderFilmProduction> => ({
        scene: stage,
        camera,
        seek: (seconds: number): void => place(seconds),
        dispose: (): void => {},
      }),
    },
  ).create();
  try {
    place(1);
    return draw.inspectPlaced!({
      time: { filmSeconds: 1, outputFrame: 10 },
      scene: stage,
      camera,
      width: 64,
      height: 64,
      mode: "capture",
      place,
    });
  } finally {
    draw.dispose();
    plate.geometry.dispose();
    mover.geometry.dispose();
    material.dispose();
  }
}

/* The packet's sweep findings between the mover and the plate. */
function sweeps(
  packet: IAutoMovieInspectionDiagnostics,
): IAutoMovieInspectionDiagnostics.IFinding[] {
  return packet.findings.filter(
    (finding: IAutoMovieInspectionDiagnostics.IFinding): boolean =>
      finding.paths.some((path: string): boolean => path.endsWith("mover")) &&
      finding.paths.some((path: string): boolean => path.endsWith("plate")) &&
      finding.witness.time?.filmSeconds !== 1,
  );
}

/* Whether the packet defers a motion interval at the subdivision limit. */
function deferred(packet: IAutoMovieInspectionDiagnostics): boolean {
  return packet.coverage.some(
    (row: IAutoMovieInspectionDiagnostics.ICoverage): boolean =>
      !row.success &&
      row.type === "deferred" &&
      row.reason === "motion-subdivision-limit",
  );
}
