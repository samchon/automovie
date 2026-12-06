import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IInstancedPolygonTrack } from "./IInstancedPolygonTrack";
import { packInstancedTrackPage } from "./packInstancedTrackPage";
import { planInstancedTrackPages } from "./planInstancedTrackPages";

describe("packInstancedTrackPage", (): void => {
  test("packs exact Float32 texels with nearest filtering, clamp wrapping and no mipmaps", (): void => {
    const values: Float64Array = new Float64Array([
      1.5, 2.5, 3.5, 0, 0, 0, 0, 1,
      4.5, 5.5, 6.5, 0.02, 0, 0, 0, 1,
    ]);
    const track: IInstancedPolygonTrack = {
      rate: 24,
      start: 0,
      frames: 1,
      offsets: [0],
      order: ["hips"],
      values,
    };
    const plan = planInstancedTrackPages([track]);
    const texture: THREE.DataTexture = packInstancedTrackPage([track], plan.pages[0]!);
    try {
      assert.equal(texture.format, THREE.RGBAFormat);
      assert.equal(texture.type, THREE.FloatType);
      assert.equal(texture.minFilter, THREE.NearestFilter);
      assert.equal(texture.magFilter, THREE.NearestFilter);
      assert.equal(texture.wrapS, THREE.ClampToEdgeWrapping);
      assert.equal(texture.wrapT, THREE.ClampToEdgeWrapping);
      assert.equal(texture.generateMipmaps, false);
      assert.equal(texture.colorSpace, THREE.NoColorSpace);
      const data: Float32Array = texture.image.data as Float32Array;
      assert.deepEqual(Array.from(data.slice(0, 16)), Array.from(new Float32Array(values)));
    } finally {
      texture.dispose();
    }
  });
});
