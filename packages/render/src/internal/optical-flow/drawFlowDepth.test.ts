import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderFramebufferContext } from "../../scene/viewer/IAutoMovieRenderFramebufferContext";
import type { IFlowDepthTarget } from "./IFlowDepthTarget";
import { drawFlowDepth } from "./drawFlowDepth";

describe("drawFlowDepth buffer pooling", (): void => {
  function mockRenderer(fillValue: () => number): THREE.WebGLRenderer {
    let target: THREE.WebGLRenderTarget | null = null;
    const viewport: THREE.Vector4 = new THREE.Vector4(0, 0, 4, 4);
    const scissor: THREE.Vector4 = new THREE.Vector4(0, 0, 4, 4);
    let scissorTest: boolean = false;
    const clearColor: THREE.Color = new THREE.Color(0x000000);
    let clearAlpha: number = 1;
    const context: IAutoMovieRenderFramebufferContext & {
      getExtension(name: string): object | null;
    } = {
      SCISSOR_BOX: 0x0c10,
      SCISSOR_TEST: 0x0c11,
      getParameter: (): number[] => [0, 0, 4, 4],
      isEnabled: (): boolean => scissorTest,
      getExtension: (name: string): object | null =>
        name === "EXT_color_buffer_float" ? {} : null,
    };
    return {
      autoClear: true,
      toneMapping: THREE.NoToneMapping,
      getClearColor: (out: THREE.Color): THREE.Color => out.copy(clearColor),
      getClearAlpha: (): number => clearAlpha,
      setClearColor: (color: THREE.ColorRepresentation, alpha?: number): void => {
        clearColor.set(color);
        if (alpha !== undefined) clearAlpha = alpha;
      },
      getRenderTarget: (): THREE.WebGLRenderTarget | null => target,
      getActiveCubeFace: (): number => 0,
      getActiveMipmapLevel: (): number => 0,
      setRenderTarget: (next: THREE.WebGLRenderTarget | null): void => {
        target = next;
      },
      getViewport: (out: THREE.Vector4): THREE.Vector4 => out.copy(viewport),
      getCurrentViewport: (out: THREE.Vector4): THREE.Vector4 =>
        out.copy(viewport),
      setViewport: (
        x: number | THREE.Vector4,
        y?: number,
        w?: number,
        h?: number,
      ): void => {
        if (x instanceof THREE.Vector4) viewport.copy(x);
        else viewport.set(x, y ?? 0, w ?? 0, h ?? 0);
      },
      getScissor: (out: THREE.Vector4): THREE.Vector4 => out.copy(scissor),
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
      getContext: () => context,
      render: (): void => undefined,
      readRenderTargetPixels: (
        _target: THREE.WebGLRenderTarget,
        _x: number,
        _y: number,
        _w: number,
        _h: number,
        buffer: Float32Array,
      ): void => {
        buffer.fill(fillValue());
      },
    } as unknown as THREE.WebGLRenderer;
  }

  test("reuses holder.target and grow-only holder.pixels across calls", (): void => {
    let sample: number = 0.25;
    const renderer: THREE.WebGLRenderer = mockRenderer((): number => sample);
    const holder: IFlowDepthTarget = { target: undefined };
    const scene: THREE.Scene = new THREE.Scene();
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();

    try {
      const first: Float32Array = drawFlowDepth(holder, renderer, scene, camera, 2, 2);
      const firstTarget: THREE.WebGLRenderTarget | undefined = holder.target;
      const firstBacking: ArrayBufferLike = first.buffer;
      assert.equal(first.length, 16);
      assert.equal(first[0], 0.25);

      // Same size reuses exact same target and Float32Array.
      sample = 0.5;
      const second: Float32Array = drawFlowDepth(holder, renderer, scene, camera, 2, 2);
      assert.equal(holder.target, firstTarget);
      assert.equal(second, first);
      assert.equal(second[0], 0.5);

      // Smaller size returns exact-length subarray sharing the same backing buffer.
      sample = 0.75;
      const shrunk: Float32Array = drawFlowDepth(holder, renderer, scene, camera, 1, 1);
      assert.equal(shrunk.length, 4);
      assert.equal(shrunk.buffer, firstBacking);
      assert.equal(shrunk[0], 0.75);

      // Larger size grows the backing buffer.
      sample = 0.125;
      const grown: Float32Array = drawFlowDepth(holder, renderer, scene, camera, 4, 2);
      assert.equal(grown.length, 32);
      assert.notEqual(grown.buffer, firstBacking);
      assert.equal(grown[0], 0.125);
    } finally {
      holder.target?.dispose();
    }
  });
});
