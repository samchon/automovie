import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import type { IAutoMovieRenderFilmResponseRenderer } from "../../scene/lighting/IAutoMovieRenderFilmResponseRenderer";
import { applyFilmMediumPass } from "./applyFilmMediumPass";
import { applySceneMedia } from "./applySceneMedia";
import { createFilmMediumPass } from "./createFilmMediumPass";
import { disposeFilmMediumPass } from "./disposeFilmMediumPass";
import type { IFilmMediumPass } from "./IFilmMediumPass";

interface IDraw {
  target: THREE.WebGLRenderTarget | null;
  autoClear: boolean;
  material: THREE.Material;
  scene: THREE.Object3D;
}

function host(
  pass: IFilmMediumPass,
  prior: THREE.WebGLRenderTarget | null,
  fail: boolean = false,
): { renderer: IAutoMovieRenderFilmResponseRenderer; draws: IDraw[] } {
  const draws: IDraw[] = [];
  let current: THREE.WebGLRenderTarget | null = prior;
  const renderer: IAutoMovieRenderFilmResponseRenderer = {
    render: (scene: THREE.Object3D): void => {
      draws.push({ target: current, autoClear: renderer.autoClear, material: pass.quad.material, scene });
      if (fail) throw new Error("lost context");
    },
    getRenderTarget: (): THREE.WebGLRenderTarget | null => current,
    setRenderTarget: (target: THREE.WebGLRenderTarget | null): void => {
      current = target;
    },
    toneMapping: THREE.NoToneMapping,
    toneMappingExposure: 1,
    autoClear: false,
    shadowMap: { autoUpdate: true, enabled: false },
  };
  return { renderer, draws };
}

function hazy(): THREE.Scene {
  const scene: THREE.Scene = new THREE.Scene();
  applySceneMedia(scene, [{ scattering: 0.1, absorption: 0.2, anisotropy: 0 }]);
  scene.add(new THREE.PointLight(0xffffff, 2, 10));
  return scene;
}

describe("applyFilmMediumPass", (): void => {
  test("keeps a march failure and restores clearing when rebinding also fails", () => {
    const pass = createFilmMediumPass();
    const destination = new THREE.WebGLRenderTarget(32, 32);
    const primary = new Error("march");
    const secondary = new Error("rebind");
    const renderer: IAutoMovieRenderFilmResponseRenderer = {
      ...host(pass, destination).renderer,
      render: () => { throw primary; },
      setRenderTarget: (target) => {
        if (target === destination) throw secondary;
      },
    };
    const linear = new THREE.WebGLRenderTarget(8, 4);
    let errors: unknown[] = [];
    try {
      applyFilmMediumPass(pass, {
        renderer, scene: hazy(), camera: new THREE.PerspectiveCamera(), linear, index: 1,
      });
    } catch (error) {
      errors = error instanceof AggregateError ? error.errors : [error];
    } finally {
      disposeFilmMediumPass(pass);
      destination.dispose();
      linear.dispose();
    }
    assert.deepEqual({ errors, clear: renderer.autoClear }, { errors: [primary, secondary], clear: false });
  });
  test("draws nothing and allocates nothing for a scene without a medium", (): void => {
    const pass: IFilmMediumPass = createFilmMediumPass();
    const { renderer, draws } = host(pass, null);
    const linear: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(4, 4);
    applyFilmMediumPass(pass, { renderer, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), linear, index: 0 });
    assert.deepEqual(draws, []);
    assert.equal(pass.target, null);
    assert.equal(pass.programs.size, 0);
  });

  test("marches into its own target, copies back over the linear target, and restores the renderer", (): void => {
    const pass: IFilmMediumPass = createFilmMediumPass();
    const prior: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(1, 1);
    const { renderer, draws } = host(pass, prior);
    const linear: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(6, 4);
    applyFilmMediumPass(pass, { renderer, scene: hazy(), camera: new THREE.PerspectiveCamera(), linear, index: 2 });
    const program: THREE.RawShaderMaterial | undefined = pass.programs.get("1|point:none");
    assert.deepEqual(draws, [
      { target: pass.target, autoClear: true, material: program, scene: pass.frame },
      { target: linear, autoClear: false, material: pass.copy, scene: pass.frame },
    ]);
    assert.deepEqual([pass.target?.width, pass.target?.height], [6, 4]);
    assert.equal(pass.copy.uniforms.tSource?.value, pass.target?.texture);
    assert.equal(program?.uniforms.tColor?.value, linear.texture);
    assert.equal(renderer.getRenderTarget(), prior);
    assert.equal(renderer.autoClear, false);
  });

  test("reads the lights' drawn shadow maps only when the renderer's shadows are enabled", (): void => {
    const pass: IFilmMediumPass = createFilmMediumPass();
    const { renderer } = host(pass, null);
    const scene: THREE.Scene = new THREE.Scene();
    applySceneMedia(scene, [{ scattering: 0.1, absorption: 0.2, anisotropy: 0 }]);
    const light: THREE.PointLight = new THREE.PointLight();
    light.castShadow = true;
    const map: THREE.WebGLCubeRenderTarget = new THREE.WebGLCubeRenderTarget(4);
    map.depthTexture = new THREE.DepthTexture(4, 4);
    map.depthTexture.compareFunction = THREE.LessEqualCompare;
    light.shadow.map = map;
    scene.add(light);
    const props = { renderer, scene, camera: new THREE.PerspectiveCamera(), linear: new THREE.WebGLRenderTarget(2, 2), index: 0 };
    applyFilmMediumPass(pass, props);
    assert.deepEqual([...pass.programs.keys()], ["1|point:none"]);
    renderer.shadowMap.enabled = true;
    applyFilmMediumPass(pass, props);
    assert.deepEqual([...pass.programs.keys()], ["1|point:none", "1|point:point"]);
    assert.equal(pass.programs.get("1|point:point")?.uniforms.uShadow0?.value, map.depthTexture);
  });

  test("restores the renderer's target and autoClear when a draw throws", (): void => {
    const pass: IFilmMediumPass = createFilmMediumPass();
    const { renderer } = host(pass, null, true);
    renderer.autoClear = false;
    assert.throws(
      () =>
        applyFilmMediumPass(pass, {
          renderer,
          scene: hazy(),
          camera: new THREE.PerspectiveCamera(),
          linear: new THREE.WebGLRenderTarget(2, 2),
          index: 0,
        }),
      /lost context/,
    );
    assert.equal(renderer.getRenderTarget(), null);
    assert.equal(renderer.autoClear, false);
  });
});
