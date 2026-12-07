import assert from "node:assert/strict";
import { test } from "vitest";
import {
  type IAutoMovieRenderFramebufferContext,
  type IAutoMovieRenderFramebufferRenderer,
} from "../../index";
import { throws } from "node:assert/strict";
import { Vector4, WebGLRenderTarget, type Vector4Tuple } from "three";

import { captureFramebufferRestore } from "./captureFramebufferRestore";

/**
 * A framebuffer restore rebinds the captured subresource with its effective
 * rectangle and returns the target's authored fields after the bind.
 *
 * Scenarios:
 *
 * 1. Capture reads distinct logical and physical scissor and viewport values.
 * 2. Restoration writes the logical fields first, then hands the captured physical
 *    values to the native bind.
 * 3. After a failed bind the original cause escapes and the texture target keeps
 *    its authored settings.
 *
 * The typed host port records exact integer raster rectangles and indices.
 * Actual framebuffer completeness and native drawing use a browser host.
 *
 */
test("captures and restores the framebuffer state a draw borrows", (): void => {
  const target: WebGLRenderTarget = new WebGLRenderTarget(128, 128);
  target.viewport.set(20, 21, 22, 23);
  target.scissor.set(30, 31, 32, 33);
  target.scissorTest = false;

  function unavailable(): never {
    throw new Error("Unexpected native framebuffer access");
  }
  const context: IAutoMovieRenderFramebufferContext = {
    SCISSOR_BOX: 0x0c10,
    SCISSOR_TEST: 0x0c11,
    FRAMEBUFFER: 0x8d40,
    DEPTH_ATTACHMENT: 0x8d00,
    FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE: 0x8cd0,
    FRAMEBUFFER_ATTACHMENT_OBJECT_NAME: 0x8cd1,
    TEXTURE: 0x1702,
    getParameter: (name: number): Int32Array =>
      name === 0x0c10 ? new Int32Array([40, 41, 42, 43]) : unavailable(),
    isEnabled: (name: number): boolean =>
      name === 0x0c11 ? true : unavailable(),
    getFramebufferAttachmentParameter: unavailable,
    isTexture: unavailable,
    deleteTexture: unavailable,
  };
  const calls: string[] = [];
  const failure: Error = new Error("The selected target could not be rebound");
  let failBinding: boolean = false;
  const renderer: IAutoMovieRenderFramebufferRenderer = {
    getRenderTarget: (): WebGLRenderTarget => target,
    getActiveCubeFace: (): number => 3,
    getActiveMipmapLevel: (): number => 2,
    getViewport: (out: Vector4): Vector4 => out.set(1, 2, 3, 4),
    getScissor: (out: Vector4): Vector4 => out.set(5, 6, 7, 8),
    getScissorTest: (): boolean => false,
    getCurrentViewport: (out: Vector4): Vector4 => out.set(9, 10, 11, 12),
    getContext: (): IAutoMovieRenderFramebufferContext => context,
    setViewport: (
      rect: Vector4 | number,
      y?: number,
      width?: number,
      height?: number,
    ): void => {
      calls.push("viewport");
      const measured: Vector4 | number =
        y === undefined ? rect : new Vector4(Number(rect), y, width, height);
      assert.deepEqual(measured,
        new Vector4(1, 2, 3, 4),
      );
    },
    setScissor: (
      rect: Vector4 | number,
      y?: number,
      width?: number,
      height?: number,
    ): void => {
      calls.push("scissor");
      const measured: Vector4 | number =
        y === undefined ? rect : new Vector4(Number(rect), y, width, height);
      assert.deepEqual(measured,
        new Vector4(5, 6, 7, 8),
      );
    },
    setScissorTest: (enabled: boolean): void => {
      calls.push("test");
      assert.deepEqual(enabled, false);
    },
    setRenderTarget: (
      selected: WebGLRenderTarget | null,
      face?: number,
      mip?: number,
    ): void => {
      calls.push("bind");
      assert.ok(selected === target);
      assert.deepEqual([face, mip], [3, 2]);
      assert.deepEqual({
          viewport: target.viewport.toArray(),
          scissor: target.scissor.toArray(),
          test: target.scissorTest,
        },
        { viewport: [9, 10, 11, 12], scissor: [40, 41, 42, 43], test: true },
      );
      if (failBinding) throw failure;
    },
    resetState: unavailable,
  };

  const restore: () => void = captureFramebufferRestore(renderer);
  assert.deepEqual(calls, []);
  restore();
  assert.deepEqual(calls, [
    "viewport",
    "scissor",
    "test",
    "bind",
  ]);
  const authored: {
    viewport: Vector4Tuple;
    scissor: Vector4Tuple;
    test: boolean;
  } = {
    viewport: [20, 21, 22, 23],
    scissor: [30, 31, 32, 33],
    test: false,
  };
  assert.deepEqual({
      viewport: target.viewport.toArray(),
      scissor: target.scissor.toArray(),
      test: target.scissorTest,
    },
    authored,
  );

  failBinding = true;
  throws(restore, (error: unknown): boolean => error === failure);
  assert.deepEqual({
      viewport: target.viewport.toArray(),
      scissor: target.scissor.toArray(),
      test: target.scissorTest,
    },
    authored,
  );
});
