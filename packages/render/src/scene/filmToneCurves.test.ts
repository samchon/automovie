import type {
  AutoMovieToneMapping,
  IAutoMovieSceneEnvironment,
} from "@automovie/interface";
import * as THREE from "three";
import { createFilmResponseRendererDouble } from "../../../../tooling/test-runner/src/support/render/createFilmResponseRendererDouble";
import { createScenePassRendererDouble } from "../../../../tooling/test-runner/src/support/render/createScenePassRendererDouble";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import {
  AutoMovieRenderFilmResponseShaders,
  AutoMovieRenderFilmResponseStage,
  AutoMovieRenderScenePass,
  type IAutoMovieRenderScenePassRenderer,
} from "../index";

const cases: readonly (readonly [
  AutoMovieToneMapping,
  THREE.ToneMapping,
  number,
])[] = [
  ["none", THREE.NoToneMapping, 0],
  ["acesFilmic", THREE.ACESFilmicToneMapping, 1],
  ["agx", THREE.AgXToneMapping, 2],
  ["neutral", THREE.NeutralToneMapping, 3],
];

describe("film tone curves", (): void => {
  test(
    "sets the scene pass curve from either delivery or the scene environment",
    (): void => {
      const scene: THREE.Scene = new THREE.Scene();
      const camera: THREE.Camera = new THREE.Camera();
      const draws: THREE.ToneMapping[] = [];
      const renderer: IAutoMovieRenderScenePassRenderer =
        createScenePassRendererDouble((): void => {
          draws.push(renderer.toneMapping);
        });
      const original: THREE.ToneMapping = renderer.toneMapping;
      for (const [curve, expected] of cases) {
        const environment: IAutoMovieSceneEnvironment = {
          image: null,
          background: null,
          intensity: 1,
          rotationDeg: 0,
          exposure: 1,
          toneMapping: curve,
          shadows: { enabled: false, type: "pcf" },
        };
        AutoMovieRenderScenePass.render(
          renderer,
          scene,
          camera,
          null,
          "beauty",
          curve,
        );
        AutoMovieRenderScenePass.render(
          renderer,
          scene,
          camera,
          environment,
          "beauty",
        );
        assert.deepEqual(draws.splice(0), [expected, expected], curve);
        assert.equal(renderer.toneMapping, original);
      }
    },
  );
  test(
    "passes the chosen curve to the response shader at unit exposure",
    (): void => {
      const double: createFilmResponseRendererDouble.IDouble =
        createFilmResponseRendererDouble({
          toneMapping: THREE.NoToneMapping,
          exposure: 2,
        });
      const stage: AutoMovieRenderFilmResponseStage =
        new AutoMovieRenderFilmResponseStage();
      const scene: THREE.Scene = new THREE.Scene();
      const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
      try {
        for (const [curve, , index] of cases) {
          double.renders.length = 0;
          stage.draw({
            renderer: double.renderer,
            scene,
            camera,
            optics: { ev100: 0, toneMapping: curve },
            seconds: 0,
            width: 32,
            height: 18,
          });
          // With an empty scene, the response quad is the last draw.
          const program: Record<string, unknown> | null | undefined =
            double.renders.at(-1)?.program;
          assert.deepEqual(
            [program?.uCurve, program?.toneMappingExposure],
            [index, 1],
            curve,
          );
        }
      } finally {
        stage.dispose();
      }
    },
  );
  test(
    "dispatches the response branches to the supplied three.js tone curves",
    (): void => {
      const shader: string = AutoMovieRenderFilmResponseShaders.final;
      assert.ok(shader.includes(THREE.ShaderChunk.tonemapping_pars_fragment));
      assert.match(shader, /if \(uCurve == 1\) c = ACESFilmicToneMapping\(c\);/u);
      assert.match(shader, /if \(uCurve == 2\) c = AgXToneMapping\(c\);/u);
      assert.match(shader, /if \(uCurve == 3\) c = NeutralToneMapping\(c\);/u);
    },
  );
});
