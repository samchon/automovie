import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, onTestFinished, test } from "vitest";

import type {
  IAutoMovieControlRecordCamera,
  IAutoMovieDrawnFilmCameras,
  IAutoMoviePinholeCamera,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import { applySceneDeliveryCrop } from "../camera-inspection/applySceneDeliveryCrop";
import { observedProjection } from "../camera-inspection/observedProjection";
import { recordControlCamera } from "./recordControlCamera";

describe("recordControlCamera", (): void => {
  function film(): AutoMovieCompiler["film"] {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    onTestFinished((): void => compiler.close());
    return compiler.film;
  }

  const raster = { width: 320, height: 180 };

  test("places world points where a zoomed and cropped drawing camera puts them", (): void => {
    const drawn: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 100);
    drawn.position.set(3, 1.6, -2);
    drawn.up.set(0.1, 1, 0);
    drawn.lookAt(-1, 1.2, 4);
    drawn.zoom = 1.25;
    drawn.updateProjectionMatrix();
    drawn.updateMatrixWorld(true);
    const points: THREE.Vector3[] = [
      new THREE.Vector3(-1, 1.2, 4),
      new THREE.Vector3(0, 0, 1),
      new THREE.Vector3(1.5, 2, 3),
    ];
    const whole: number[][] = points.map((point) => pixel(point, drawn, raster));
    applySceneDeliveryCrop(drawn, { left: 0.25, top: 0.125, right: 0.75, bottom: 0.625 });
    const record: IAutoMovieControlRecordCamera = recordControlCamera(film(), 7, 0.875, {
      shown: source("street", drawn, raster),
      layers: [{ ...source("street", drawn, raster), weight: 1 }],
    });
    assert.deepEqual([record.index, record.seconds], [7, 0.875]);
    for (const camera of [record.guide.camera, record.film[0]!.camera])
      for (const [index, point] of points.entries()) {
        const seen: number[] = reproject(camera, point);
        const expected: number[] = pixel(point, drawn, raster);
        assert.ok(
          Math.hypot(seen[0]! - expected[0]!, seen[1]! - expected[1]!) < 1e-6,
          `${seen} is not ${expected}`,
        );
        // The crop moved the point, so a record without it would miss.
        assert.ok(Math.hypot(seen[0]! - whole[index]![0]!, seen[1]! - whole[index]![1]!) > 1);
      }
  });

  test("keeps each layer's shot, clock, weight and own camera", (): void => {
    const near: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 100);
    near.position.set(0, 0, 2);
    near.updateMatrixWorld(true);
    const far: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 100);
    far.position.set(0, 0, 8);
    far.updateMatrixWorld(true);
    const record: IAutoMovieControlRecordCamera = recordControlCamera(film(), 0, 0, {
      shown: source("near", near, raster),
      layers: [
        { ...source("near", near, raster), weight: 0.75 },
        { ...source("far", far, raster), weight: 0.25 },
      ],
    });
    assert.deepEqual(
      record.film.map((layer) => [layer.entry, layer.shot, layer.time, layer.weight]),
      [
        [0, "near", 2.5, 0.75],
        [0, "far", 2.5, 0.25],
      ],
    );
    assert.deepEqual(
      record.film.map((layer) => layer.camera.translation.z),
      [2, 8],
    );
    assert.equal(record.guide.shot, "near");
  });

  test("refuses a frame whose picture reports no camera", (): void => {
    assert.throws(
      (): unknown => recordControlCamera(film(), 4, 1, undefined),
      /^Error: Control frame 4 reports no film camera$/,
    );
  });
});

function source(
  shot: string,
  camera: THREE.PerspectiveCamera,
  raster: { width: number; height: number },
): IAutoMovieDrawnFilmCameras.ISource {
  return {
    entry: 0,
    shot,
    time: 2.5,
    projection: observedProjection(camera, raster)!,
  };
}

/** Where three itself projects a point, from the raster's top left corner. */
function pixel(
  point: THREE.Vector3,
  camera: THREE.Camera,
  raster: { width: number; height: number },
): number[] {
  const ndc: THREE.Vector3 = point.clone().project(camera);
  return [((ndc.x + 1) / 2) * raster.width, ((1 - ndc.y) / 2) * raster.height];
}

function reproject(
  camera: IAutoMoviePinholeCamera,
  point: IAutoMovieVector3,
): number[] {
  const turned: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(camera.rotation, point);
  const depth: number = turned.z + camera.translation.z;
  return [
    (camera.fx * (turned.x + camera.translation.x)) / depth + camera.cx,
    (camera.fy * (turned.y + camera.translation.y)) / depth + camera.cy,
  ];
}
