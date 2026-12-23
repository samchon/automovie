import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { DrawingContextDouble } from "../test/viewer/DrawingContextDouble";
import { createViewportResize } from "./createViewportResize";

describe("createViewportResize", (): void => {
  /** Open a native perspective camera over a CPU-only buffer-size port. */
  function viewport(context?: DrawingContextDouble): {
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
          context?.set(width, height, ratio);
        },
        ...(context === undefined
          ? {}
          : {
              getContext: (): WebGL2RenderingContext =>
                context as unknown as WebGL2RenderingContext,
            }),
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

  test("changes neither owner for a hidden viewport or a refused ratio", (): void => {
    const { camera, resize, changes } = viewport();
    const projection: number[] = camera.projectionMatrix.toArray();
    for (const [width, height, ratio] of [
      [0, 300, 1],
      [-1, 300, 1],
      [300, 0, 1],
      [1, 1, 0.5],
    ] as const)
      assert.equal(resize(width, height, ratio), false);
    for (const ratio of [0, -1, Infinity])
      assert.throws(() => resize(300, 300, ratio), /pixel ratio/u);
    assert.deepEqual(changes, []);
    assert.equal(camera.aspect, 800 / 450);
    assert.deepEqual(camera.projectionMatrix.toArray(), projection);
    assert.equal(resize(400, 300, 1), true);
    assert.equal(camera.aspect, 4 / 3);
  });

  test("draws a viewport beyond the device's limit once, at the limit, with its own aspect", (): void => {
    const { camera, resize, changes } = viewport(
      new DrawingContextDouble([16_384, 16_384, 16_384, 16_384], Infinity),
    );
    assert.equal(resize(40_000, 10_000, 1), true);
    assert.equal(resize(40_000, 10_000, 1), false);
    assert.deepEqual(changes, [[40_000, 10_000, 16_384 / 40_000]]);
    assert.equal(camera.aspect, 4);
  });
});
