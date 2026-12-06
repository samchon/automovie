import type {
  AutoMovieToneMapping,
  IAutoMovieSceneEnvironment,
} from "@automovie/interface";
import * as THREE from "three";

import { createScenePassRendererDouble } from "../../../../../tooling/test-runner/src/support/render/createScenePassRendererDouble";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRenderScenePassRenderer } from "../../scene/IAutoMovieRenderScenePassRenderer";
import { renderScenePass } from "./renderScenePass";

describe("renderScenePass", (): void => {
  const curves: readonly (readonly [AutoMovieToneMapping, THREE.ToneMapping])[] = [
    ["none", THREE.NoToneMapping],
    ["acesFilmic", THREE.ACESFilmicToneMapping],
    ["agx", THREE.AgXToneMapping],
    ["neutral", THREE.NeutralToneMapping],
  ];

  function environment(curve: AutoMovieToneMapping): IAutoMovieSceneEnvironment {
    return {
      image: null,
      background: null,
      intensity: 1,
      rotationDeg: 0,
      exposure: 1,
      toneMapping: curve,
      shadows: { enabled: false, type: "pcf" },
    };
  }

  test("draws a beauty pass on the delivery's or the environment's curve and restores the renderer's own", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const camera: THREE.Camera = new THREE.Camera();
    const drawn: THREE.ToneMapping[] = [];
    const renderer: IAutoMovieRenderScenePassRenderer =
      createScenePassRendererDouble((): void => {
        drawn.push(renderer.toneMapping);
      });
    const own: THREE.ToneMapping = renderer.toneMapping;
    for (const [curve, expected] of curves) {
      renderScenePass(renderer, scene, camera, null, "beauty", curve);
      renderScenePass(renderer, scene, camera, environment(curve), "beauty");
      assert.deepEqual(drawn.splice(0), [expected, expected], curve);
      assert.equal(renderer.toneMapping, own, curve);
    }
  });

  test("restores the renderer's curve after the draw fails and keeps the draw's failure", (): void => {
    const failure: Error = new Error("context lost");
    const renderer: IAutoMovieRenderScenePassRenderer =
      createScenePassRendererDouble((): void => {
        throw failure;
      });
    const own: THREE.ToneMapping = renderer.toneMapping;
    assert.throws(
      (): void =>
        renderScenePass(
          renderer,
          new THREE.Scene(),
          new THREE.Camera(),
          environment("agx"),
          "beauty",
        ),
      (error: unknown): boolean => error === failure,
    );
    assert.equal(renderer.toneMapping, own);
  });
});
