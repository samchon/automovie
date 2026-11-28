import type {
  AutoMovieToneMapping,
  IAutoMovieSceneEnvironment,
} from "@automovie/interface";
import {
  AutoMovieRenderFilmResponseShaders,
  AutoMovieRenderFilmResponseStage,
  AutoMovieRenderScenePass,
  type IAutoMovieRenderScenePassRenderer,
} from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

import { createFilmResponseRendererDouble } from "../../internal/createFilmResponseRendererDouble";
import { createScenePassRendererDouble } from "../../internal/createScenePassRendererDouble";

/**
 * Both GPU paths draw each tone curve with three.js's own shader function: the
 * compiled-scene pass through the renderer's tone-mapping constant, and the
 * film's final pass through three.js's tone-mapping chunk compiled into its
 * program.
 *
 * Scenarios:
 *
 * 1. The compiled-scene pass draws a scene without an environment under the
 *    delivery's `NoToneMapping`, `ACESFilmicToneMapping`, `AgXToneMapping` and
 *    `NeutralToneMapping` for `none`, `acesFilmic`, `agx` and `neutral`, and a
 *    scene whose environment names the curve under the same four.
 * 2. The film stage's final pass draws with `uCurve` 0, 1, 2 and 3 for the four
 *    curves, with the chunk's `toneMappingExposure` held at 1.
 * 3. The final program contains three.js's `tonemapping_pars_fragment` verbatim,
 *    and its `uCurve` branches 1, 2 and 3 call `ACESFilmicToneMapping`,
 *    `AgXToneMapping` and `NeutralToneMapping`.
 */
export function test_render_scene_tone_curves(): void {
  // 1. The compiled-scene pass sets three.js's constant for each curve.
  const scene: THREE.Scene = new THREE.Scene();
  const drawn: THREE.ToneMapping[] = [];
  const renderer: IAutoMovieRenderScenePassRenderer =
    createScenePassRendererDouble((): void => {
      drawn.push(renderer.toneMapping);
    });
  for (const curve of CURVES)
    AutoMovieRenderScenePass.render(
      renderer,
      scene,
      new THREE.Camera(),
      null,
      "beauty",
      curve,
    );
  for (const curve of CURVES)
    AutoMovieRenderScenePass.render(
      renderer,
      scene,
      new THREE.Camera(),
      environment(curve),
      "beauty",
    );
  TestValidator.equals(
    "the compiled-scene pass draws under three.js's matching curve",
    drawn,
    [...CONSTANTS, ...CONSTANTS],
  );

  // 2. The film's final pass selects the matching branch at unit exposure.
  const double: createFilmResponseRendererDouble.IDouble =
    createFilmResponseRendererDouble({
      toneMapping: THREE.NoToneMapping,
      exposure: 2,
    });
  const stage: AutoMovieRenderFilmResponseStage =
    new AutoMovieRenderFilmResponseStage();
  const selected: unknown[][] = CURVES.map(
    (curve: AutoMovieToneMapping): unknown[] => {
      double.renders.length = 0;
      stage.draw({
        renderer: double.renderer,
        scene,
        camera: new THREE.PerspectiveCamera(),
        optics: { ev100: 0, toneMapping: curve },
        seconds: 0,
        width: 32,
        height: 18,
      });
      // The response quad is the last draw; the scene draws no overlays.
      const program: Record<string, unknown> | null =
        double.renders[double.renders.length - 1]!.program;
      return [program?.uCurve, program?.toneMappingExposure];
    },
  );
  stage.dispose();
  TestValidator.equals(
    "the final pass selects each curve's branch at unit chunk exposure",
    selected,
    [
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
    ],
  );

  // 3. The branches call three.js's chunk functions.
  const final: string = AutoMovieRenderFilmResponseShaders.final;
  TestValidator.predicate(
    "the final program compiles three.js's tone-mapping chunk",
    final.includes(THREE.ShaderChunk.tonemapping_pars_fragment),
  );
  TestValidator.equals(
    "each uCurve branch calls its three.js curve",
    ["ACESFilmicToneMapping", "AgXToneMapping", "NeutralToneMapping"].map(
      (name: string, k: number): boolean =>
        final.includes(`(uCurve == ${k + 1}) c = ${name}(c);`),
    ),
    [true, true, true],
  );
}

/** Every curve, in the final pass's branch order. */
const CURVES: readonly AutoMovieToneMapping[] = [
  "none",
  "acesFilmic",
  "agx",
  "neutral",
];

/** Three.js's constant for each of `CURVES`. */
const CONSTANTS: readonly THREE.ToneMapping[] = [
  THREE.NoToneMapping,
  THREE.ACESFilmicToneMapping,
  THREE.AgXToneMapping,
  THREE.NeutralToneMapping,
];

/** A scene environment that names `curve`. */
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
