import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderFramebufferContext } from "../../scene/IAutoMovieRenderFramebufferContext";
import type { IDrawDownsampler } from "./IDrawDownsampler";
import { createDrawDownsampler } from "./createDrawDownsampler";
import { disposeDrawDownsampler } from "./disposeDrawDownsampler";
import { downsampleDrawCanvas } from "./downsampleDrawCanvas";

describe("downsampleDrawCanvas", (): void => {
  test("requires WebGL2, copyFramebufferToTexture and readRenderTargetPixelsAsync", (): void => {
    const base: Parameters<typeof createDrawDownsampler>[0] = {
      capabilities: { isWebGL2: true },
      copyFramebufferToTexture: (): void => undefined,
      readRenderTargetPixelsAsync: async (): Promise<Uint8Array> =>
        new Uint8Array(0),
    };
    assert.equal(createDrawDownsampler(base).enabled, true);
    assert.equal(
      createDrawDownsampler({ ...base, capabilities: { isWebGL2: false } })
        .enabled,
      false,
    );
    assert.equal(
      createDrawDownsampler({ ...base, capabilities: undefined }).enabled,
      false,
    );
  });

  test("restores renderer state before awaiting readRenderTargetPixelsAsync and supports factors 1 and 2", async (): Promise<void> => {
    const events: string[] = [];
    let releaseRead: (() => void) | undefined;
    let currentAutoClear: boolean = true;
    let currentToneMapping: THREE.ToneMapping = THREE.ACESFilmicToneMapping;
    let currentExposure: number = 1.25;
    let currentTarget: THREE.WebGLRenderTarget | null = null;
    const viewport: THREE.Vector4 = new THREE.Vector4(0, 0, 8, 8);
    const scissor: THREE.Vector4 = new THREE.Vector4(0, 0, 8, 8);
    let scissorTest: boolean = false;

    const renderer: Parameters<typeof downsampleDrawCanvas>[1] &
      Parameters<typeof createDrawDownsampler>[0] = {
      capabilities: { isWebGL2: true },
      get autoClear(): boolean {
        return currentAutoClear;
      },
      set autoClear(value: boolean) {
        currentAutoClear = value;
      },
      get toneMapping(): THREE.ToneMapping {
        return currentToneMapping;
      },
      set toneMapping(value: THREE.ToneMapping) {
        currentToneMapping = value;
      },
      get toneMappingExposure(): number {
        return currentExposure;
      },
      set toneMappingExposure(value: number) {
        currentExposure = value;
      },
      getRenderTarget: (): THREE.WebGLRenderTarget | null => currentTarget,
      getActiveCubeFace: (): number => 0,
      getActiveMipmapLevel: (): number => 0,
      setRenderTarget: (target: THREE.WebGLRenderTarget | null): void => {
        currentTarget = target;
      },
      getViewport: (target: THREE.Vector4): THREE.Vector4 =>
        target.copy(viewport),
      getCurrentViewport: (target: THREE.Vector4): THREE.Vector4 =>
        target.copy(viewport),
      setViewport: (
        x: number | THREE.Vector4,
        y?: number,
        w?: number,
        h?: number,
      ): void => {
        if (x instanceof THREE.Vector4) viewport.copy(x);
        else viewport.set(x, y ?? 0, w ?? 0, h ?? 0);
      },
      getScissor: (target: THREE.Vector4): THREE.Vector4 =>
        target.copy(scissor),
      setScissor: (
        x: number | THREE.Vector4,
        y?: number,
        w?: number,
        h?: number,
      ): void => {
        if (x instanceof THREE.Vector4) scissor.copy(x);
        else scissor.set(x, y ?? 0, w ?? 0, h ?? 0);
      },
      getScissorTest: (): boolean => scissorTest,
      setScissorTest: (value: boolean): void => {
        scissorTest = value;
      },
      getContext: (): IAutoMovieRenderFramebufferContext => ({
        SCISSOR_BOX: 0x0c10,
        SCISSOR_TEST: 0x0c11,
        FRAMEBUFFER: 0x8d40,
        DEPTH_ATTACHMENT: 0x8d00,
        FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE: 0x8cd0,
        FRAMEBUFFER_ATTACHMENT_OBJECT_NAME: 0x8cd1,
        TEXTURE: 0x1702,
        getParameter: (): number[] => [0, 0, 8, 8],
        isEnabled: (): boolean => scissorTest,
        getFramebufferAttachmentParameter: (): null => null,
        isTexture: (): boolean => false,
        deleteTexture: (): void => undefined,
      }),
      resetState: (): void => {
        events.push("resetState");
      },
      copyFramebufferToTexture: (): void => {
        events.push("copy");
      },
      render: (): void => {
        events.push("render");
      },
      readRenderTargetPixelsAsync: (
        _target: THREE.WebGLRenderTarget,
        _x: number,
        _y: number,
        w: number,
        h: number,
        buffer: THREE.TypedArray,
      ): Promise<THREE.TypedArray> => {
        events.push(`async-start ${w}x${h}`);
        return new Promise<THREE.TypedArray>(
          (resolve: (out: THREE.TypedArray) => void): void => {
            releaseRead = (): void => {
              if (buffer instanceof Uint8Array) buffer.fill(42);
              events.push("async-resolve");
              resolve(buffer);
            };
          },
        );
      },
    };

    const downsampler: IDrawDownsampler = createDrawDownsampler(renderer);
    const pending: Promise<Uint8Array | undefined> = downsampleDrawCanvas(
      downsampler,
      renderer,
      8,
      4,
      2,
    );
    // State must already be restored synchronously while the GPU PBO transfer is in flight.
    assert.equal(currentAutoClear, true);
    assert.equal(currentToneMapping, THREE.ACESFilmicToneMapping);
    assert.equal(currentExposure, 1.25);
    assert.equal(currentTarget, null);
    assert.deepEqual(events, [
      "resetState",
      "copy",
      "render",
      "async-start 4x2",
    ]);
    releaseRead!();
    const out2x: Uint8Array | undefined = await pending;
    assert.ok(out2x !== undefined);
    assert.equal(out2x.length, 4 * 2 * 4);
    assert.equal(out2x[0], 42);

    // Factor 1 reuses the same downsampler with a 1x target.
    const pending1x: Promise<Uint8Array | undefined> = downsampleDrawCanvas(
      downsampler,
      renderer,
      3,
      3,
      1,
    );
    releaseRead!();
    const out1x: Uint8Array | undefined = await pending1x;
    assert.ok(out1x !== undefined);
    assert.equal(out1x.length, 3 * 3 * 4);
    disposeDrawDownsampler(downsampler);
    assert.equal(
      await downsampleDrawCanvas(downsampler, renderer, 4, 4, 2),
      undefined,
    );
  });
});
