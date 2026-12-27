import type { IAutoMovieDepthRange } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { fitDepthRange } from "./fitDepthRange";
import { readDepthGrey } from "./readDepthGrey";

describe("fitDepthRange", (): void => {
  // A watch and a valley: the same two laws hold at any size of a scene.
  const cameras: readonly THREE.PerspectiveCamera[] = [
    new THREE.PerspectiveCamera(40, 1, 0.01, 0.05),
    new THREE.PerspectiveCamera(40, 1, 10, 50_000),
  ];

  test("takes the ends nobody states from the camera", (): void => {
    for (const camera of cameras) {
      const { near, far } = camera;
      assert.deepEqual(fitDepthRange({ law: "linear", near: 0, far: 0 }, camera), { law: "linear", near: 0, far });
      assert.deepEqual(fitDepthRange({ law: "inverse", near: 0, far: 0 }, camera), { law: "inverse", near, far });
      const mixed: IAutoMovieDepthRange = { law: "inverse", near: 0, far: 2 * near };
      assert.deepEqual(fitDepthRange(mixed, camera), { law: "inverse", near, far: 2 * near });
    }
  });

  test("keeps the ends that are stated", (): void => {
    for (const range of [
      { law: "linear", near: 0, far: 3 },
      { law: "inverse", near: 1, far: 3 },
    ] as const)
      assert.equal(fitDepthRange(range, cameras[0]!), range);
  });

  test("gives a range that can be drawn for a parallel camera and one without a far plane", (): void => {
    const parallel: THREE.OrthographicCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, -5, 5);
    const endless: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(40, 1, 0.1, Infinity);
    for (const camera of [parallel, endless])
      for (const law of ["linear", "inverse"] as const) {
        const range: IAutoMovieDepthRange = fitDepthRange({ law, near: 0, far: 0 }, camera);
        const { scale, offset } = readDepthGrey(range);
        const [first, last]: number[] = [range.near, range.far].map((depth: number): number =>
          offset + scale * (law === "inverse" ? 1 / depth : depth));
        // The nearest end is white and the farthest black.
        assert.ok(Math.abs(first! - 1) < 1e-12 && Math.abs(last!) < 1e-12, `${law} ${first} ${last}`);
      }
  });
});
