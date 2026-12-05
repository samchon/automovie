import type {
  IAutoMovieFilmTimelineSegment,
  IAutoMovieInspectionDiagnostics,
  IAutoMoviePathFrame,
} from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../test/src/support/unit";
import {
  AutoMovieRenderFilm,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderFilmProduction,
  type IAutoMovieRenderMotionTrailSource,
} from "../index";

describe("AutoMovieRenderFilm", (): void => {
  test("A film's baked path walk reaches its inspection trail as the authored route", async (): Promise<void> => {
    function frame(time: number, x: number): IAutoMoviePathFrame {
      return {
        time,
        position: { x, y: 0, z: 0 },
        yawDeg: 90,
        tangent: { x: 1, y: 0, z: 0 },
      };
    }
    const walk: IAutoMovieRenderFilmProduction.IPathWalk = {
      id: "walker-route",
      path: "walker",
      shot: "walk",
      startSeconds: 1,
      requestedSpeed: 1.2,
      locomotion: {
        motion: {
          id: "walk",
          skeleton: "human",
          duration: 2,
          loop: "none",
          keyframes: [],
        },
        frames: [frame(0, 0), frame(2, 2)],
        length: 2,
        speed: 1,
        cycles: 2,
      },
    };
    const film = AutoMovieRenderFilm.empty({ durationSeconds: 3, fps: 30 });
    const subject: IAutoMovieRenderDrawScene = await AutoMovieRenderFilm.subject(
      "walk",
      {
        ...film,
        create: async (): Promise<IAutoMovieRenderFilmProduction> => ({
          ...(await film.create()),
          pathWalks: [walk],
        }),
      },
    ).create();
    const source: IAutoMovieRenderMotionTrailSource = subject.inspectMotionTrail!;
    const object: THREE.Object3D = new THREE.Object3D();
    function read(
      path: string,
      shot: string,
      seconds: number,
    ): IAutoMovieRenderMotionTrailSource.IObservation | undefined {
      const time: IAutoMovieInspectionDiagnostics.ITime = {
        filmTime: 10 + seconds,
        shot: { path: shot, time: seconds },
      };
      return source.read({ time, entry: 0, path, object });
    }

    // Inside the clip.
    const inside: IAutoMovieRenderMotionTrailSource.IObservation | undefined =
      read("walker", "walk", 1.5);
    assert.deepEqual(
      inside?.route,
      {
      id: "walker-route",
      points: [
        { x: 0, y: 0, z: 0 },
        { x: 2, y: 0, z: 0 },
      ],
      requestedSpeed: 1.2,
      effectiveSpeed: 1,
    },
      "route",
    );
    assert.equal(
      inside?.baseline !== undefined &&
        Math.abs(inside.baseline.time - 0.5) <= 1e-12 &&
        Math.abs(inside.baseline.position.x - 0.5) <= 1e-12 &&
        Math.abs(inside.baseline.yawDeg - 90) <= 1e-12,
      true,
      "baseline halfway along the first second",
    );
    assert.equal(
      inside?.phase !== undefined && Math.abs(inside.phase - 0.5) <= 1e-12,
      true,
      "half a cycle into the walk",
    );

    // Outside the walk's node, clock or span.
    assert.deepEqual(read("walker", "other", 1.5), undefined, "another shot");
    assert.deepEqual(read("prop", "walk", 1.5), undefined, "another node");
    assert.deepEqual(read("walker", "walk", 0.5), undefined, "before the clip");
    subject.dispose();
  });

  test("productionVisualDeliveryOccurrence names a timeline segment by its index, frame range and shot", (): void => {
    const segment: IAutoMovieFilmTimelineSegment = {
      shot: "s1",
      sourceInFrame: 0,
      sourceOutFrame: 10,
      startFrame: 10,
      endFrame: 20,
      headHandleFrames: 0,
      tailHandleFrames: 0,
      transitionIn: { kind: "cut" },
      transitionOut: { kind: "cut" },
    };
    assert.deepEqual(
      AutoMovieRenderFilm.productionVisualDeliveryOccurrence(segment, 2),
      "occurrence:2:10-20:s1",
      "the name",
    );
  });

  test("defers unsampled crossings and reports witnessed quarter-frame contacts", async (): Promise<void> => {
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
          time: { filmTime: 1, outputFrame: 10 },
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
          finding.witness.time?.filmTime !== 1,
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

    const fast: IAutoMovieInspectionDiagnostics = await capture(3.7, -2.3);
    assert.deepEqual(
      [sweeps(fast).length, deferred(fast)],
      [0, true],
      "a crossing finer than a quarter frame is not read as clear",
    );
    const slow: IAutoMovieInspectionDiagnostics = await capture(0.75, -0.75);
    assert.deepEqual(
      [
        sweeps(slow).map(
          (finding: IAutoMovieInspectionDiagnostics.IFinding): number =>
            Math.round((finding.witness.time?.filmTime ?? NaN) * 1000),
        ),
        deferred(slow),
      ],
      [[950], false],
      "a crossing a quarter-frame instant shows is found there",
    );
  });
});
