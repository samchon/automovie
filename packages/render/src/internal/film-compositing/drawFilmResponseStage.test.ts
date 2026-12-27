import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieToneMapping,
  IAutoMovieFilmOptics,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderFilmResponseRenderer } from "../../scene/lighting/IAutoMovieRenderFilmResponseRenderer";
import { applySceneMedia } from "../volumetric-lighting/applySceneMedia";
import { createFilmResponseStage } from "./createFilmResponseStage";
import { disposeFilmResponseStage } from "./disposeFilmResponseStage";
import { drawFilmResponseStage } from "./drawFilmResponseStage";
import type { IFilmResponseStage } from "./IFilmResponseStage";

describe("drawFilmResponseStage", (): void => {
  test("draws a scene without optics plainly, on the renderer's own state", (): void => {
    const host: IResponseHost = createHost(THREE.ACESFilmicToneMapping, 2);
    const stage: IFilmResponseStage = createFilmResponseStage();
    const scene: THREE.Scene = new THREE.Scene();
    try {
      drawFilmResponseStage(stage, props(host, scene, undefined));
      assert.deepEqual(host.drawn, [
        {
          object: scene,
          target: host.own,
          toneMapping: THREE.ACESFilmicToneMapping,
          exposure: 2,
          curve: null,
        },
      ]);
    } finally {
      disposeFilmResponseStage(stage);
    }
  });

  test("marches haze without optics on the renderer's own curve, into a target as light", (): void => {
    const host: IResponseHost = createHost(THREE.AgXToneMapping, 2);
    const stage: IFilmResponseStage = createFilmResponseStage();
    const scene: THREE.Scene = new THREE.Scene();
    applySceneMedia(scene, [{ scattering: 0.1, absorption: 0, anisotropy: 0 }]);
    try {
      drawFilmResponseStage(stage, props(host, scene, undefined));
      // The scene, the march, its copy back and the response.
      assert.deepEqual(
        host.drawn.map(({ target }: IResponseHost["drawn"][number]): unknown => target),
        [stage.targets?.linear, stage.medium.target, stage.targets?.linear, host.own],
      );
      const uniforms: Record<string, THREE.IUniform> = stage.final.uniforms;
      assert.deepEqual([uniforms.uCurve?.value, uniforms.uAlpha?.value, uniforms.uLinear?.value], [2, 1, 1]);
      assert.ok(Math.abs(stage.response.elements[0]! - 2) < 1e-12);
      assert.deepEqual([host.renderer.toneMapping, host.renderer.toneMappingExposure], [THREE.AgXToneMapping, 2]);
    } finally {
      disposeFilmResponseStage(stage);
    }
  });

  test("walks and places the scene of a hazy picture once", (): void => {
    const host: IResponseHost = createHost(THREE.NoToneMapping, 1);
    const stage: IFilmResponseStage = createFilmResponseStage();
    const scene: THREE.Scene = new THREE.Scene();
    applySceneMedia(scene, [{ scattering: 0.1, absorption: 0, anisotropy: 0 }]);
    const group: THREE.Group = new THREE.Group();
    let walks: number = 0;
    let places: number = 0;
    Object.defineProperty(group, "visible", {
      get: (): boolean => {
        ++walks;
        return true;
      },
    });
    group.updateMatrixWorld = (force?: boolean): void => {
      ++places;
      THREE.Group.prototype.updateMatrixWorld.call(group, force);
    };
    scene.add(group.add(new THREE.PointLight()));
    try {
      drawFilmResponseStage(stage, props(host, scene, { ev100: 0, toneMapping: "none" }));
      assert.deepEqual([host.drawn.length, walks, places], [4, 1, 1]);
    } finally {
      disposeFilmResponseStage(stage);
    }
  });

  test("draws the linear light untoned, then the response at the optics' curve into the host's target, at unit exposure", (): void => {
    const curves: readonly (readonly [AutoMovieToneMapping, number])[] = [
      ["none", 0],
      ["acesFilmic", 1],
      ["agx", 2],
      ["neutral", 3],
    ];
    const stage: IFilmResponseStage = createFilmResponseStage();
    const scene: THREE.Scene = new THREE.Scene();
    try {
      for (const [curve, index] of curves) {
        const host: IResponseHost = createHost(THREE.NoToneMapping, 2);
        drawFilmResponseStage(
          stage,
          props(host, scene, { ev100: 0, toneMapping: curve }),
        );
        assert.equal(host.drawn.length, 2, curve);
        const [linear, response] = host.drawn;
        assert.equal(linear?.object, scene, curve);
        assert.equal(linear?.target, stage.targets?.linear, curve);
        assert.deepEqual(
          [linear?.toneMapping, linear?.exposure],
          [THREE.NoToneMapping, 1],
          curve,
        );
        assert.equal(response?.object, stage.frame, curve);
        assert.deepEqual(
          [response?.target, response?.toneMapping, response?.exposure, response?.curve],
          [host.own, THREE.NoToneMapping, 1, index],
          curve,
        );
        assert.deepEqual(
          [host.renderer.getRenderTarget(), host.renderer.toneMapping, host.renderer.toneMappingExposure],
          [host.own, THREE.NoToneMapping, 2],
          curve,
        );
      }
    } finally {
      disposeFilmResponseStage(stage);
    }
  });

  test("averages the samples of an output pixel in the response", (): void => {
    const stage: IFilmResponseStage = createFilmResponseStage();
    const scene: THREE.Scene = new THREE.Scene();
    try {
      for (const supersample of [undefined, 1, 5]) {
        drawFilmResponseStage(stage, {
          ...props(createHost(THREE.NoToneMapping, 1), scene, { ev100: 0, toneMapping: "agx" }),
          ...(supersample === undefined ? {} : { supersample }),
        });
        assert.equal(stage.final.uniforms.uBlock?.value, supersample ?? 1);
      }
    } finally {
      disposeFilmResponseStage(stage);
    }
  });

  test("restores the renderer and the scene's background after a failed draw", (): void => {
    const host: IResponseHost = createHost(THREE.AgXToneMapping, 1.5);
    const failure: Error = new Error("context lost");
    const renderer: IAutoMovieRenderFilmResponseRenderer = {
      ...host.renderer,
      render: (): void => {
        throw failure;
      },
    };
    const stage: IFilmResponseStage = createFilmResponseStage();
    const scene: THREE.Scene = new THREE.Scene();
    const backdrop: THREE.Color = new THREE.Color(0x336699);
    scene.background = backdrop;
    try {
      assert.throws(
        (): void =>
          drawFilmResponseStage(stage, {
            ...props(host, scene, { ev100: 0, toneMapping: "agx" }),
            renderer,
          }),
        (error: unknown): boolean => error === failure,
      );
      assert.deepEqual(
        [renderer.toneMapping, renderer.toneMappingExposure, renderer.autoClear, renderer.shadowMap.autoUpdate],
        [THREE.AgXToneMapping, 1.5, true, true],
      );
      assert.equal(scene.background, backdrop);
    } finally {
      disposeFilmResponseStage(stage);
    }
  });
});

interface IResponseHost {
  readonly own: THREE.WebGLRenderTarget;
  readonly renderer: IAutoMovieRenderFilmResponseRenderer;
  readonly drawn: {
    object: THREE.Object3D;
    target: THREE.WebGLRenderTarget | null;
    toneMapping: THREE.ToneMapping;
    exposure: number;
    curve: unknown;
  }[];
}

function createHost(
  toneMapping: THREE.ToneMapping,
  exposure: number,
): IResponseHost {
  const own: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(32, 18);
  let target: THREE.WebGLRenderTarget | null = own;
  const drawn: IResponseHost["drawn"] = [];
  const renderer: IAutoMovieRenderFilmResponseRenderer = {
    toneMapping,
    toneMappingExposure: exposure,
    autoClear: true,
    shadowMap: { autoUpdate: true },
    getRenderTarget: (): THREE.WebGLRenderTarget | null => target,
    setRenderTarget: (next: THREE.WebGLRenderTarget | null): void => {
      target = next;
    },
    render: (object: THREE.Object3D): void => {
      let curve: unknown = null;
      object.traverse((child: THREE.Object3D): void => {
        if (
          child instanceof THREE.Mesh &&
          child.material instanceof THREE.RawShaderMaterial
        )
          curve = child.material.uniforms.uCurve?.value ?? null;
      });
      drawn.push({
        object,
        target,
        toneMapping: renderer.toneMapping,
        exposure: renderer.toneMappingExposure,
        curve,
      });
    },
  };
  return { own, renderer, drawn };
}

function props(
  host: IResponseHost,
  scene: THREE.Scene,
  optics: IAutoMovieFilmOptics | undefined,
): Parameters<typeof drawFilmResponseStage>[1] {
  return {
    renderer: host.renderer,
    scene,
    camera: new THREE.PerspectiveCamera(),
    optics,
    seconds: 0,
    width: 32,
    height: 18,
  };
}
