import { AutoMovieFilmResponse } from "@automovie/film";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieToneMapping,
  IAutoMovieSceneEnvironment,
} from "@automovie/interface";
import * as THREE from "three";
import { createFilmResponseRendererDouble } from "../../internal/test/render/createFilmResponseRendererDouble";
import { createScenePassRendererDouble } from "../../internal/test/render/createScenePassRendererDouble";
import {
  AutoMovieRenderFilmResponseShaders,
  AutoMovieRenderFilmResponseStage,
  AutoMovieRenderScenePass,
  type IAutoMovieRenderScenePassRenderer,
} from "../../index";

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
      const chunk: string = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
        /\s+/gu,
        "",
      );
      for (const token of [
        "0.59719",
        "0.0245786",
        "0.983729",
        "-12.47393",
        "4.026069",
        "15.5",
        "0.15",
      ])
        assert.ok(chunk.includes(token), `missing Three tone curve constant ${token}`);
    },
  );
  test(
    "matches the unit-exposure shader curves after sRGB encoding",
    (): void => {
      // Three's column-major shader matrices evaluated at (0.18, 0.5, 1.2),
      // then clamped and encoded. Six decimals cover binary32 colour rounding.
      const encoded: Record<AutoMovieToneMapping, readonly number[]> = {
        none: [0.46135613, 0.73535698, 1],
        acesFilmic: [0.6083574, 0.77332901, 0.90562961],
        agx: [0.56311405, 0.70639182, 0.8354027],
        neutral: [0.40828566, 0.6505053, 0.95934659],
      };
      for (const [curve] of cases) {
        // At EV 0 the camera divides scene light by 1.2 before tone mapping.
        const respond = (color: [number, number, number]): number[] =>
          AutoMovieFilmResponse.respondAutoMovieFilmColor({
            optics: { ev100: 0, toneMapping: curve },
            color,
          });
        const black: number[] = respond([0, 0, 0]);
        const mid: number[] = respond([0.216, 0.6, 1.44]);
        const bright: number[] = respond([4.8, 4.8, 4.8]);
        for (let i: number = 0; i < 3; ++i) {
          assert.ok(
            Math.abs(mid[i]! - encoded[curve][i]!) < 1e-6,
            `${curve} channel ${i} produced ${mid[i]}`,
          );
          assert.ok(black[i]! >= 0 && black[i]! <= 1e-4, `${curve} black[${i}]`);
          assert.ok(mid[i]! > black[i]!, `${curve} mid[${i}]`);
          assert.ok(bright[i]! >= mid[i]!, `${curve} bright[${i}]`);
          assert.ok(bright[i]! <= 1 + 1e-6, `${curve} bright[${i}] bounded`);
        }
      }
    },
  );
});
