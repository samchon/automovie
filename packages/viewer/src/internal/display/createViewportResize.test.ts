import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createViewportResize } from "./createViewportResize";

describe("createViewportResize", (): void => {
  /** Open a native perspective camera over a CPU-only buffer-size port. */
  function viewport(): {
    camera: THREE.PerspectiveCamera;
    resize: ReturnType<typeof createViewportResize>;
    changes: number[][];
  } {
    let dimensions: readonly [number, number, number] = [800, 450, 1];
    const changes: number[][] = [];
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(90, 800 / 450, 0.1, 100);
    const resize: ReturnType<typeof createViewportResize> = createViewportResize({
      camera,
      renderer: {
        getSize: (target) => target.set(dimensions[0], dimensions[1]),
        getPixelRatio: () => dimensions[2],
        setDrawingBufferSize: (width, height, ratio) => {
          dimensions = [width, height, ratio];
          changes.push([width, height, ratio]);
        },
      },
    });
    return { camera, resize, changes };
  }

  test("updates CSS dimensions, pixel ratio and native projection only as needed", (): void => {
    const { camera, resize, changes } = viewport();
    assert.equal(resize(600, 300, 1), true);
    assert.equal(camera.aspect, 2);
    // A 90° vertical field of view at aspect 2 has focal scale 1 / 2.
    assert.ok(Math.abs(camera.projectionMatrix.elements[0]! - 0.5) < 1e-12);
    assert.equal(resize(600, 300, 1), false);
    assert.equal(resize(600, 300, 1.5), true);
    camera.aspect = 4;
    camera.updateProjectionMatrix();
    assert.equal(resize(600, 300, 1.5), true);
    assert.equal(camera.aspect, 2);
    assert.ok(Math.abs(camera.projectionMatrix.elements[0]! - 0.5) < 1e-12);
    assert.deepEqual(changes, [[600, 300, 1], [600, 300, 1.5]]);
  });

  test("refuses zero, subpixel and overflowing buffers before mutating either owner", (): void => {
    const { camera, resize, changes } = viewport();
    const projection: number[] = camera.projectionMatrix.toArray();
    for (const [width, height, ratio] of [
      [0, 300, 1],
      [-1, 300, 1],
      [300, 0, 1],
      [300, 300, 0],
      [1, 1, 0.5],
      [300, 300, Infinity],
      [2, 1, 0xffffffff],
    ] as const) {
      assert.throws(() => resize(width, height, ratio), /viewport|extents/iu);
    }
    assert.deepEqual(changes, []);
    assert.equal(camera.aspect, 800 / 450);
    assert.deepEqual(camera.projectionMatrix.toArray(), projection);
  });
});
