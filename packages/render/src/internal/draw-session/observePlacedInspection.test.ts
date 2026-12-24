import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import {
  AutoMovieRenderDraw,
  type IAutoMovieRenderDrawScene,
} from "../../index";
import { Object3D, PerspectiveCamera, Scene } from "three";

import { nclose, throwsError } from "@automovie/config";

/** The clocks and translation-only matrix positions are exact binary values. */
const EXACT_TOLERANCE: number = 0;

/** Ratios of projection coefficients cover the division and native rounding. */
const ASPECT_TOLERANCE: number = 16 * Number.EPSILON;

/**
 * Inspection receives the delivery camera and the exact output index for an
 * admitted placed sample, and refuses packets on other clocks.
 *
 * Scenarios:
 *
 * 1. At four fps, second 0.5 is output frame 2. The observer supplies that index
 *    even if its producer supplies only a source-shot clock.
 * 2. An off-grid sample and the end boundary have no output index. Synchronous
 *    film placement refreshes world matrices and is omitted for a shot seek.
 * 3. Another film second, another frame, or a frame on an off-grid sample is
 *    refused. A subject without a producer has no observation.
 *
 */
test("gives the delivery camera and exact output frame to an admitted placed sample and refuses other clocks", (): void => {
  const scene: Scene = new Scene();
  const subjectRoot: Object3D = new Object3D();
  scene.add(subjectRoot);
  const camera: PerspectiveCamera = new PerspectiveCamera(90, 1, 1, 20);
  const placements: number[] = [];
  const samples: IAutoMovieRenderDrawScene.IPlacedSample[] = [];
  /** The shape of the delivery picture each observer saw. */
  const ratios: number[] = [];
  const sourceClock: IAutoMovieInspectionDiagnostics.IShotTime = {
    path: "shot:hold",
    time: 0.125,
  };
  const base: IAutoMovieRenderDrawScene = {
    scene,
    camera,
    durationSeconds: 1,
    fps: 4,
    width: 320,
    height: 160,
    seek: async (): Promise<void> => {},
    place: (seconds: number): void => {
      placements.push(seconds);
      camera.position.x = 4 * seconds;
      subjectRoot.position.x = 8 * seconds;
    },
    dispose: (): void => {},
  };
  const subject: IAutoMovieRenderDrawScene = {
    ...base,
    inspectPlaced: (
      sample: IAutoMovieRenderDrawScene.IPlacedSample,
    ): IAutoMovieInspectionDiagnostics => {
      samples.push(sample);
      ratios.push(
        camera.projectionMatrix.elements[5]! /
          camera.projectionMatrix.elements[0]!,
      );
      if (sample.mode === "viewer" && sample.place !== undefined) {
        sample.place(0.25);
        assert.ok(
            nclose(camera.matrixWorld.elements[12]!, 1, EXACT_TOLERANCE) &&
            nclose(subjectRoot.matrixWorld.elements[12]!, 2, EXACT_TOLERANCE),
        );
        sample.place(sample.time.filmTime);
      }
      return {
        scope: "set/hold",
        time: { filmTime: sample.time.filmTime, shot: sourceClock },
        findings: [],
        coverage: [],
      };
    },
  };
  const exact: IAutoMovieInspectionDiagnostics =
    AutoMovieRenderDraw.observeAutoMoviePlacedInspection(
      subject,
      0.5,
      "viewer",
    )!;
  const sample: IAutoMovieRenderDrawScene.IPlacedSample = samples[0]!;
  assert.ok(
      sample.camera === camera &&
      sample.scene === scene &&
      sample.width === 320 &&
      sample.height === 160 &&
      nclose(ratios[0]!, 2, ASPECT_TOLERANCE),
  );
  // The observer saw the raster's shape; the scene's camera has its own again.
  assert.equal(camera.aspect, 1);
  assert.equal(
    camera.projectionMatrix.elements[5],
    camera.projectionMatrix.elements[0],
  );
  assert.ok(
      sample.time.outputFrame === 2 &&
      exact.time.outputFrame === 2 &&
      exact.time.shot?.path === sourceClock.path &&
      nclose(exact.time.shot.time, 0.125, EXACT_TOLERANCE) &&
      nclose(exact.time.filmTime, 0.5, EXACT_TOLERANCE) &&
      placements.length === 2 &&
      nclose(placements[0]!, 0.25, EXACT_TOLERANCE) &&
      nclose(placements[1]!, 0.5, EXACT_TOLERANCE),
  );

  const offGrid: IAutoMovieInspectionDiagnostics =
    AutoMovieRenderDraw.observeAutoMoviePlacedInspection(
      subject,
      0.375,
      "capture",
      undefined,
      true,
    )!;
  const end: IAutoMovieInspectionDiagnostics = AutoMovieRenderDraw.observeAutoMoviePlacedInspection(
    subject,
    1,
    "delivery",
  )!;
  assert.ok(
      offGrid.time.outputFrame === undefined &&
      end.time.outputFrame === undefined &&
      samples[1]!.place === undefined &&
      samples[2]!.place !== undefined,
  );

  const invalid: {
    seconds: number;
    time: IAutoMovieInspectionDiagnostics.ITime;
  }[] = [
    { seconds: 0.5, time: { filmTime: 0.25 } },
    { seconds: 0.5, time: { filmTime: 0.5, outputFrame: 1 } },
    { seconds: 0.375, time: { filmTime: 0.375, outputFrame: 2 } },
  ];
  for (const { seconds, time } of invalid)
    assert.ok(throwsError(
        () =>
          AutoMovieRenderDraw.observeAutoMoviePlacedInspection(
            {
              ...base,
              inspectPlaced: (): IAutoMovieInspectionDiagnostics => ({
                scope: "set/hold",
                time,
                findings: [],
                coverage: [],
              }),
            },
            seconds,
            "viewer",
          ),
        "Inspection diagnostics do not match the placed sample",
      ),
    );
  assert.deepEqual(AutoMovieRenderDraw.observeAutoMoviePlacedInspection(base, 0.5, "viewer"),
    undefined,
  );
});

/**
 * A subject's own observations join the stock one.
 *
 * 1. A crank gap measured in a second step is reported beside the first packet
 *    under its scope, on the same sample.
 * 2. A step that finds nothing adds nothing, and alone gives no packet.
 */
test("joins the findings of every observation of one placed sample", (): void => {
  const base: IAutoMovieRenderDrawScene = {
    scene: new Scene(),
    camera: new PerspectiveCamera(90, 1, 1, 20),
    durationSeconds: 1,
    fps: 4,
    width: 320,
    height: 160,
    seek: async (): Promise<void> => {},
    dispose: (): void => {},
  };
  const seen: IAutoMovieRenderDrawScene.IPlacedSample[] = [];
  function packet(
    scope: string,
    check: string,
  ): (
    sample: IAutoMovieRenderDrawScene.IPlacedSample,
  ) => IAutoMovieInspectionDiagnostics {
    return (
      sample: IAutoMovieRenderDrawScene.IPlacedSample,
    ): IAutoMovieInspectionDiagnostics => {
      seen.push(sample);
      return {
        scope,
        time: { filmTime: sample.time.filmTime },
        findings: [],
        coverage: [{ check, key: "crank", required: false, success: true }],
      };
    };
  }
  const silent: IAutoMovieRenderDrawScene.IPlacedStep = {
    id: "silent",
    phase: "observe",
    disturbedBy: 0,
    run: (): undefined => undefined,
  };
  const joined: IAutoMovieInspectionDiagnostics | undefined =
    AutoMovieRenderDraw.observeAutoMoviePlacedInspection(
      {
        ...base,
        inspectPlaced: packet("shot/engine", "collision"),
        placedSteps: [
          silent,
          { id: "gap", phase: "observe", disturbedBy: 0, run: packet("gap", "gap") },
        ],
      },
      0.5,
      "viewer",
    );
  assert.equal(joined?.scope, "shot/engine");
  assert.equal(joined?.time.outputFrame, 2);
  assert.deepEqual(
    joined?.coverage.map(({ check }): string => check),
    ["collision", "gap"],
  );
  assert.equal(seen[0], seen[1]);
  assert.equal(
    AutoMovieRenderDraw.observeAutoMoviePlacedInspection(
      { ...base, placedSteps: [silent] },
      0.5,
      "viewer",
    ),
    undefined,
  );
});
