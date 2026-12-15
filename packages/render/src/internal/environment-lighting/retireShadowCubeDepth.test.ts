import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import type { IAutoMovieRenderFramebufferContext } from "../../scene/viewer/IAutoMovieRenderFramebufferContext";
import type { IAutoMovieRenderFramebufferRenderer } from "../../scene/viewer/IAutoMovieRenderFramebufferRenderer";
import { retireShadowCubeDepth } from "./retireShadowCubeDepth";

/** An in-memory framebuffer host holding the `live` texture handles. */
function host(live: Set<WebGLTexture>, log: string[], failDelete: boolean = false): IAutoMovieRenderFramebufferRenderer {
  const prior: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(2, 2);
  const gl: IAutoMovieRenderFramebufferContext = {
    SCISSOR_BOX: 0x0c10,
    SCISSOR_TEST: 0x0c11,
    FRAMEBUFFER: 0x8d40,
    DEPTH_ATTACHMENT: 0x8d00,
    FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE: 0x8cd0,
    FRAMEBUFFER_ATTACHMENT_OBJECT_NAME: 0x8cd1,
    TEXTURE: 0x1702,
    getParameter: (): Int32Array => new Int32Array([0, 0, 2, 2]),
    isEnabled: (): boolean => false,
    getFramebufferAttachmentParameter: (): null => null,
    isTexture: (texture: WebGLTexture | null): boolean => texture !== null && live.has(texture),
    deleteTexture: (texture: WebGLTexture | null): void => {
      log.push("delete");
      if (failDelete) throw new Error("context lost");
      if (texture !== null) live.delete(texture);
    },
  };
  return {
    getRenderTarget: (): THREE.WebGLRenderTarget => prior,
    setRenderTarget: (target: THREE.WebGLRenderTarget | THREE.WebGLRenderTarget<THREE.Texture[]> | null): void => {
      log.push(target === prior ? "rebind" : "bind");
    },
    getActiveCubeFace: (): number => 0,
    getActiveMipmapLevel: (): number => 0,
    getViewport: (out: THREE.Vector4): THREE.Vector4 => out.set(0, 0, 2, 2),
    setViewport: (): void => {},
    getScissor: (out: THREE.Vector4): THREE.Vector4 => out.set(0, 0, 2, 2),
    setScissor: (): void => {},
    getScissorTest: (): boolean => false,
    setScissorTest: (): void => {},
    getCurrentViewport: (out: THREE.Vector4): THREE.Vector4 => out.set(0, 0, 2, 2),
    resetState: (): void => {
      log.push("reset");
    },
    getContext: (): IAutoMovieRenderFramebufferContext => gl,
  };
}

describe("retireShadowCubeDepth", (): void => {
  test("deletes a live handle, resets three's cached state, then rebinds the caller's target", (): void => {
    const handle: WebGLTexture = {};
    const live: Set<WebGLTexture> = new Set([handle]);
    const log: string[] = [];
    retireShadowCubeDepth(host(live, log), handle);
    assert.equal(live.has(handle), false);
    assert.deepEqual(log, ["delete", "reset", "rebind"]);
  });

  test("skips the delete of a handle the context no longer holds", (): void => {
    const log: string[] = [];
    retireShadowCubeDepth(host(new Set(), log), {});
    assert.deepEqual(log, ["reset", "rebind"]);
  });

  test("still resets and rebinds when the delete fails, then reports the failure", (): void => {
    const handle: WebGLTexture = {};
    const log: string[] = [];
    assert.throws((): void => retireShadowCubeDepth(host(new Set([handle]), log, true), handle), /context lost/u);
    assert.deepEqual(log, ["delete", "reset", "rebind"]);
  });
});
