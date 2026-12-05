import { AutoMovieRenderSceneTexture } from "@automovie/render";
import * as THREE from "three";

import { assert, describe, test } from "../../../../test/src/support/unit";

describe("AutoMovieRenderSceneTexture", (): void => {
  test("reads a source, a render target and a transmission target through the package entry", (): void => {
    const source = AutoMovieRenderSceneTexture.readSource("albedo", new THREE.DataTexture(new Uint8Array(16), 2, 2));
    assert.deepEqual([source.width, source.height, source.format], [2, 2, "rgba8"]);
    const target = new THREE.WebGLRenderTarget(4, 4);
    assert.deepEqual(AutoMovieRenderSceneTexture.readRenderTarget("view", target).formats, ["rgba8"]);
    target.dispose();
    const transmission = AutoMovieRenderSceneTexture.readTransmissionTarget({
      owner: "view",
      transmissionScope: "shot",
      renderer: {
        getCurrentViewport: (out: THREE.Vector4): THREE.Vector4 => out.set(0, 0, 8, 4),
        transmissionResolutionScale: 1,
        capabilities: { samples: 0 },
        extensions: { has: (): boolean => false },
      },
      camera: new THREE.PerspectiveCamera(),
    });
    assert.deepEqual([transmission.width, transmission.height], [8, 4]);
  });
});
