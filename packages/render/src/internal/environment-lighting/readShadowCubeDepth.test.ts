import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import type { IAutoMovieRenderFramebufferContext } from "../../scene/viewer/IAutoMovieRenderFramebufferContext";
import type { IAutoMovieRenderFramebufferRenderer } from "../../scene/viewer/IAutoMovieRenderFramebufferRenderer";
import { readShadowCubeDepth } from "./readShadowCubeDepth";

const RENDERBUFFER: number = 0x8d41;

interface IHost {
  renderer: IAutoMovieRenderFramebufferRenderer;
  binds: [THREE.WebGLRenderTarget | null, number | undefined, number | undefined][];
}

/** Whether a bound target draws one texture, the only kind the host reports back. */
function single(
  target: THREE.WebGLRenderTarget | THREE.WebGLRenderTarget<THREE.Texture[]>,
): target is THREE.WebGLRenderTarget {
  return !Array.isArray(target.texture);
}

/** An in-memory framebuffer host whose depth attachment is `type` naming `name`. */
function host(prior: THREE.WebGLRenderTarget | null, type: number, name: WebGLTexture | null, failOn?: THREE.RenderTarget): IHost {
  const binds: IHost["binds"] = [];
  let current: THREE.WebGLRenderTarget | null = prior;
  const gl: IAutoMovieRenderFramebufferContext = {
    SCISSOR_BOX: 0x0c10,
    SCISSOR_TEST: 0x0c11,
    FRAMEBUFFER: 0x8d40,
    DEPTH_ATTACHMENT: 0x8d00,
    FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE: 0x8cd0,
    FRAMEBUFFER_ATTACHMENT_OBJECT_NAME: 0x8cd1,
    TEXTURE: 0x1702,
    getParameter: (): Int32Array => new Int32Array([0, 0, 4, 4]),
    isEnabled: (): boolean => false,
    getFramebufferAttachmentParameter: (_target: number, _attachment: number, parameter: number): number | WebGLTexture | null =>
      parameter === 0x8cd0 ? type : name,
    isTexture: (): boolean => true,
    deleteTexture: (): void => {},
  };
  const renderer: IAutoMovieRenderFramebufferRenderer = {
    getRenderTarget: (): THREE.WebGLRenderTarget | null => current,
    setRenderTarget: (target: THREE.WebGLRenderTarget | THREE.WebGLRenderTarget<THREE.Texture[]> | null, face?: number, mip?: number): void => {
      if (target !== null && target === failOn) throw new Error("bind lost");
      current = target !== null && single(target) ? target : null;
      binds.push([current, face, mip]);
    },
    getActiveCubeFace: (): number => 0,
    getActiveMipmapLevel: (): number => 0,
    getViewport: (out: THREE.Vector4): THREE.Vector4 => out.set(0, 0, 4, 4),
    setViewport: (): void => {},
    getScissor: (out: THREE.Vector4): THREE.Vector4 => out.set(0, 0, 4, 4),
    setScissor: (): void => {},
    getScissorTest: (): boolean => false,
    setScissorTest: (): void => {},
    getCurrentViewport: (out: THREE.Vector4): THREE.Vector4 => out.set(0, 0, 4, 4),
    resetState: (): void => {},
    getContext: (): IAutoMovieRenderFramebufferContext => gl,
  };
  return { renderer, binds };
}

function drawnCube(): THREE.WebGLCubeRenderTarget {
  const cube: THREE.WebGLCubeRenderTarget = new THREE.WebGLCubeRenderTarget(4);
  cube.depthTexture = new THREE.DepthTexture(4, 4);
  cube.depthTexture.needsUpdate = true;
  return cube;
}

describe("readShadowCubeDepth", (): void => {
  test("binds face 0 of the cube, reads its depth texture handle, and rebinds the caller's target", (): void => {
    const prior: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(2, 2);
    const handle: WebGLTexture = {};
    const cube: THREE.WebGLCubeRenderTarget = drawnCube();
    const { renderer, binds } = host(prior, 0x1702, handle);
    assert.equal(readShadowCubeDepth(renderer, cube), handle);
    assert.deepEqual(binds, [[cube, 0, 0], [prior, 0, 0]]);
  });

  test("reads null when the depth attachment is a renderbuffer, not a texture", (): void => {
    const { renderer } = host(null, RENDERBUFFER, {});
    assert.equal(readShadowCubeDepth(renderer, drawnCube()), null);
  });

  test("refuses a target that is not a native WebGL one, and a cube depth never drawn", (): void => {
    const { renderer, binds } = host(null, 0x1702, {});
    assert.throws((): unknown => readShadowCubeDepth(renderer, new THREE.RenderTarget(4, 4)), /native WebGL render target/u);
    const undrawn: THREE.WebGLCubeRenderTarget = new THREE.WebGLCubeRenderTarget(4);
    undrawn.depthTexture = new THREE.DepthTexture(4, 4);
    assert.throws((): unknown => readShadowCubeDepth(renderer, undrawn), /uninitialized cube depth/u);
    assert.deepEqual(binds, []);
  });

  test("rethrows a failed bind after rebinding the caller's target", (): void => {
    const prior: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(2, 2);
    const cube: THREE.WebGLCubeRenderTarget = drawnCube();
    const { renderer, binds } = host(prior, 0x1702, {}, cube);
    assert.throws((): unknown => readShadowCubeDepth(renderer, cube), /bind lost/u);
    assert.deepEqual(binds, [[prior, 0, 0]]);
  });
});
