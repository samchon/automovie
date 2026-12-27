import assert from "node:assert/strict";
import { test } from "vitest";
import { nclose } from "@automovie/config";
import { AutoMovieRenderFilmResponseStage } from "../../index";
import * as THREE from "three";

import { createFilmResponseRendererDouble } from "../../internal/test/render/createFilmResponseRendererDouble";

test("starts a fresh shutter sum and resolves exactly once for each requested sample count", () => {
  const stage = new AutoMovieRenderFilmResponseStage();
  const recording = createFilmResponseRendererDouble({ toneMapping: THREE.AgXToneMapping, exposure: 2 });
  for (const [count, width, height] of [[4, 48, 96], [2, 80, 24], [4, 48, 96]] as const) {
    const scene = new THREE.Scene();
    scene.add(width > height ? new THREE.DirectionalLight() : new THREE.PointLight());
    const input = {
      scene, renderer: recording.renderer, camera: new THREE.PerspectiveCamera(45, width / height),
      width, height, seconds: count, optics: { ev100: 1, toneMapping: "agx" as const },
    };
    recording.renders.length = 0;
    for (let index = 0; index < count; ++index) stage.accumulate({ ...input, index, count });
    stage.draw({ ...input, accumulated: true });
    const geometry = recording.renders.filter(({ object }) => object === scene);
    const sums = recording.renders.filter(({ program }) => program?.uFirst !== undefined);
    assert.equal(geometry.length, count);
    assert.equal(sums.length, count + 1);
    assert.deepEqual(sums.map(({ program }) => program!.uFirst),
      count === 2 ? [1, 0, 1] : [1, 0, 0, 0, 1]);
    assert.equal(sums.at(-1)!.target, geometry[0]!.target);
    assert.equal(sums.at(-1)!.program!.uScale, count === 2 ? 0.5 : 0.25);
    assert.equal(recording.renders.filter(({ target }) => target === null).length, 1);
    assert.equal(recording.renderer.toneMapping, THREE.AgXToneMapping);
    assert.equal(recording.renderer.toneMappingExposure, 2);
  }
  stage.dispose();
});

test("prepares the lens response once for the samples of a picture", () => {
  const stage = new AutoMovieRenderFilmResponseStage();
  let reads = 0;
  const input = {
    scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), width: 16, height: 12, seconds: 0,
    renderer: createFilmResponseRendererDouble({ toneMapping: THREE.AgXToneMapping, exposure: 1 }).renderer,
    optics: { ev100: 1, get toneMapping() { ++reads; return "agx" as const; } },
  };
  const after = [0, 1, 2, 3].map((index) => {
    stage.accumulate({ ...input, index, count: 4 });
    return reads;
  });
  assert.ok(after[0]! > 0);
  assert.deepEqual(after, after.map(() => after[0]));
  stage.dispose();
});

test("restores the sampled exposure and keeps both the sample and rebind failures", () => {
  const stage = new AutoMovieRenderFilmResponseStage();
  const draw = new Error("sample submission");
  const bind = new Error("rebind canvas");
  const renderer = {
    ...createFilmResponseRendererDouble({ toneMapping: THREE.AgXToneMapping, exposure: 3 }).renderer,
    autoClear: false,
    render: () => { throw draw; },
    setRenderTarget: (target: THREE.WebGLRenderTarget | null) => {
      if (target === null) throw bind;
    },
  };
  let errors: unknown[] = [];
  try {
    stage.accumulate({
      scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), renderer,
      width: 16, height: 12, seconds: 0, index: 0, count: 2, optics: { ev100: 0, toneMapping: "none" },
    });
  } catch (error) {
    errors = error instanceof AggregateError ? error.errors : [error];
  } finally {
    stage.dispose();
  }
  assert.deepEqual([errors, renderer.toneMapping, renderer.toneMappingExposure, renderer.autoClear],
    [[draw, bind], THREE.AgXToneMapping, 3, false]);
});

test("conserves picture weight through a fade, an explicit dissolve and a window", () => {
  const fade = { weight: 0.25 };
  for (const transparent of [true, false]) {
    const [picture, fill] = AutoMovieRenderFilmResponseStage.resolveBeautyComposition([fade], transparent).sources;
    assert(picture?.type === "picture" && picture.layer === fade);
    assert(fill?.type === "color");
    assert.equal(fill.weight, 0.75);
    assert.equal(fill.color.a, transparent ? 0 : 1);
  }
  const rect = { left: 0, top: 0, right: 1, bottom: 1 };
  const inset = { weight: 0.5, window: { crop: rect, place: rect, cover: 0.5, matte: null } };
  const layers = [fade, { weight: 0.75 }, inset];
  const full = AutoMovieRenderFilmResponseStage.resolveBeautyComposition(layers).sources;
  assert.equal(full.length, 3);
  full.forEach((source, index) => assert(source.type === "picture" && source.layer === layers[index]));
  assert.throws(() => AutoMovieRenderFilmResponseStage.resolveBeautyComposition([fade, fade]), /sum to one/);
});

test("keeps the glare energy on two rasters and excludes fractional or unsafe frame heights", () => {
  const glare = { strength: 0.5, kernels: [
    { deviation: 0.01, weight: 1 }, { deviation: 0.05, weight: 3 },
  ] };
  for (const [height, levels] of [[100, [0, 1]], [800, [2, 4]]] as const) {
    const kernels = AutoMovieRenderFilmResponseStage.planGlare(height, glare);
    assert.deepEqual(kernels.map(({ level }) => level), levels);
    assert.deepEqual(kernels.map(({ weight }) => weight), [0.25, 0.75]);
    for (const { blurs } of kernels)
      for (const { weights } of blurs) {
        assert(weights.length <= 13);
        const mass = weights[0]! + 2 * weights.slice(1).reduce((a, b) => a + b, 0);
        assert(nclose(mass, 1, 32 * Number.EPSILON));
      }
  }
  const invalid = [0, -2, 1.5, Number.MAX_SAFE_INTEGER + 1];
  const rejected = invalid.filter((height) => {
    try {
      AutoMovieRenderFilmResponseStage.planGlare(height, glare);
      return false;
    } catch (error) {
      assert(error instanceof Error && /positive whole frame height/.test(error.message));
      return true;
    }
  });
  assert.deepEqual(rejected, invalid);
});

/**
 * The film response stage carries alpha through its final pass only for a
 * picture drawn over a transparent clear, and an opaque picture keeps the final
 * pass it had before alpha was carried.
 *
 * Scenarios:
 *
 * 1. An opaque draw with optics leaves the final pass's alpha path off.
 * 2. A `transparent` draw turns it on, and so does a `coverage` draw, the graphics
 *    plate's.
 * 3. An opaque draw after them turns it off again, so no frame inherits an earlier
 *    frame's alpha mode.
 * 4. Every draw renders the scene into the linear target and the response into the
 *    canvas, the same two renders whatever the mode.
 *
 */
test("carries alpha through the final pass only for a draw over a transparent clear", (): void => {
  const scene: THREE.Scene = new THREE.Scene();
  scene.add(
    new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()),
  );
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
  const double: createFilmResponseRendererDouble.IDouble =
    createFilmResponseRendererDouble({
      toneMapping: THREE.NoToneMapping,
      exposure: 1,
    });
  const stage: AutoMovieRenderFilmResponseStage =
    new AutoMovieRenderFilmResponseStage();
  function draw(alpha?: "transparent" | "coverage"): unknown {
    double.renders.length = 0;
    stage.draw({
      renderer: double.renderer,
      scene,
      camera,
      optics: { ev100: 0, toneMapping: "none" },
      seconds: 0,
      width: 32,
      height: 18,
      ...(alpha === undefined ? {} : { alpha }),
    });
    return stage.final.uniforms.uAlpha!.value;
  }

  // 1-3. The alpha path follows each draw's mode.
  const modes: unknown[] = [
    draw(),
    draw("transparent"),
    draw("coverage"),
    draw(),
  ];
  assert.deepEqual(modes,
    [0, 1, 1, 0],
  );

  // 4. The same renders in every mode.
  draw("transparent");
  assert.deepEqual(double.renders.map(
      (render: createFilmResponseRendererDouble.IRender): unknown[] => [
        render.object === scene,
        render.target === null,
      ],
    ),
    [
      [true, false],
      [false, true],
    ],
  );
  stage.dispose();
});
