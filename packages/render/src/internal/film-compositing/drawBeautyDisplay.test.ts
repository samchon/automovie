import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderFilmResponseRenderer } from "../../scene/lighting/IAutoMovieRenderFilmResponseRenderer";
import type { IBeautyDisplay } from "./IBeautyDisplay";
import { createBeautyDisplay } from "./createBeautyDisplay";
import { disposeBeautyDisplay } from "./disposeBeautyDisplay";
import { drawBeautyDisplay } from "./drawBeautyDisplay";

describe("drawBeautyDisplay", (): void => {
  test("draws into one display-encoded multisampled frame per raster and copies its colour and depth to the host's target", (): void => {
    const display: IBeautyDisplay = createBeautyDisplay();
    const host: IHost = createHost();
    try {
      drawBeautyDisplay(display, { ...host, width: 32, height: 18 }, (): void =>
        host.renderer.render(host.scene, host.camera),
      );
      const first: THREE.WebGLRenderTarget = display.target!;
      assert.deepEqual(host.targets, [first, host.own]);
      assert.deepEqual(
        [first.width, first.height, first.texture.colorSpace],
        [32, 18, THREE.SRGBColorSpace],
      );
      assert.ok(first.samples > 1);
      // The multisampled buffer resolves only into a texture of its own format.
      assert.equal(first.texture.internalFormat, "RGBA8");
      assert.deepEqual(
        [
          display.quad.material.uniforms.tDisplay!.value,
          display.quad.material.uniforms.tDepth!.value,
        ],
        [first.texture, first.depthTexture],
      );

      drawBeautyDisplay(display, { ...host, width: 32, height: 18 }, (): void => {});
      assert.equal(display.target, first);

      let released: boolean = false;
      first.addEventListener("dispose", (): void => {
        released = true;
      });
      drawBeautyDisplay(display, { ...host, width: 32, height: 20 }, (): void => {});
      assert.ok(released);
      assert.equal(display.target?.height, 20);
      assert.equal(host.renderer.getRenderTarget(), host.own);
    } finally {
      disposeBeautyDisplay(display);
    }
    assert.equal(display.target, null);
  });

  test("copies nothing and restores the host's target and clear policy after a failed draw", (): void => {
    const display: IBeautyDisplay = createBeautyDisplay();
    const host: IHost = createHost();
    const failure: Error = new Error("context lost");
    host.renderer.autoClear = false;
    try {
      assert.throws(
        (): void =>
          drawBeautyDisplay(display, { ...host, width: 8, height: 8 }, (): void => {
            throw failure;
          }),
        (error: unknown): boolean => error === failure,
      );
      assert.deepEqual(host.targets, []);
      assert.deepEqual(
        [host.renderer.getRenderTarget(), host.renderer.autoClear],
        [host.own, false],
      );
    } finally {
      disposeBeautyDisplay(display);
    }
  });
});

interface IHost {
  readonly own: THREE.WebGLRenderTarget;
  readonly scene: THREE.Scene;
  readonly camera: THREE.Camera;
  readonly renderer: IAutoMovieRenderFilmResponseRenderer;
  readonly targets: (THREE.WebGLRenderTarget | null)[];
}

/** A renderer holding a host target, which records what each render drew into. */
function createHost(): IHost {
  const own: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(4, 4);
  const targets: IHost["targets"] = [];
  let target: THREE.WebGLRenderTarget | null = own;
  return {
    own,
    targets,
    scene: new THREE.Scene(),
    camera: new THREE.PerspectiveCamera(),
    renderer: {
      toneMapping: THREE.NoToneMapping,
      toneMappingExposure: 1,
      autoClear: true,
      shadowMap: { autoUpdate: true },
      getRenderTarget: (): THREE.WebGLRenderTarget | null => target,
      setRenderTarget: (next: THREE.WebGLRenderTarget | null): void => {
        target = next;
      },
      render: (): void => {
        targets.push(target);
      },
    },
  };
}
