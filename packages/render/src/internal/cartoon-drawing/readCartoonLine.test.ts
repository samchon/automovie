import type { IAutoMovieRenderStyleLine } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { readCartoonLine } from "./readCartoonLine";

describe("readCartoonLine", (): void => {
  const LINE: IAutoMovieRenderStyleLine = {
    width: 0.002,
    stroke: 0.001,
    color: { r: 0, g: 0, b: 0, a: null, hex: null },
  };

  test("a coin and a building that fill the same part of a picture have the same line", (): void => {
    // The width of the line on a subject, in shares of the subject's height.
    const shares: number[] = [0.02, 40].map((height: number): number => {
      // tan(15 degrees) from the difference of 45 and 30 degrees.
      const distance: number = height / (2 * (2 - Math.sqrt(3)));
      const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(30, 1, 0.01 * height, 10 * height);
      const { x, z, w }: THREE.Vector4 = readCartoonLine(camera, 1000, LINE);
      assert.equal(x, 2);
      return (x * (z + w * distance)) / height;
    });
    for (const share of shares) assert.ok(Math.abs(share - LINE.width) < 1e-9);
  });

  test("measures a pixel alike at every depth without perspective", (): void => {
    const camera: THREE.OrthographicCamera = new THREE.OrthographicCamera(-2, 2, 1, -1, 0, 10);
    const { y, z, w }: THREE.Vector4 = readCartoonLine(camera, 400, LINE);
    assert.equal(y, LINE.stroke);
    assert.ok(Math.abs(z - 2 / 400) < 1e-12);
    assert.equal(w, 0);
  });

  test("keeps full-frame widths in cropped and supersampled views at both depths", (): void => {
    for (const camera of [
      new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20),
      new THREE.PerspectiveCamera(90, 1, 0.1, 20),
    ]) {
      for (const height of [500, 1000]) {
        camera.clearViewOffset();
        const whole: THREE.Vector4 = readCartoonLine(camera, height, LINE);
        camera.setViewOffset(500, 500, 60, 40, 250, 250);
        const tile: THREE.Vector4 = readCartoonLine(camera, height / 2, LINE);
        assert.deepEqual(tile, whole);
        assert.equal(tile.x, height * LINE.width);
        for (const depth of [0.2, 10]) {
          const span: number = camera instanceof THREE.PerspectiveCamera ? 2 * depth : 2;
          assert.ok(Math.abs(tile.z + tile.w * depth - span / height) < 1e-12);
          assert.ok(Math.abs(Math.min(tile.x, tile.y / (tile.z + tile.w * depth))
            - Math.min(height * LINE.width, LINE.stroke * height / span)) < 1e-12);
        }
      }
    }
  });

  test("a style without a line still simplifies by a width", (): void => {
    const { x, y }: THREE.Vector4 = readCartoonLine(new THREE.PerspectiveCamera(), 500, null);
    assert.ok(x > 0 && y > 1e6);
  });
});
