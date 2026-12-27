import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderFramebufferContext } from "../../scene/viewer/IAutoMovieRenderFramebufferContext";
import type { IDrawDownsampler } from "./IDrawDownsampler";
import type { IDrawPixelPackContext } from "./IDrawPixelPackContext";
import { createDrawDownsampler } from "./createDrawDownsampler";
import { disposeDrawDownsampler } from "./disposeDrawDownsampler";
import { downsampleDeepTarget } from "./downsampleDeepTarget";
import { downsampleDrawCanvas } from "./downsampleDrawCanvas";
import { readDrawTargetPixels } from "./readDrawTargetPixels";

describe("downsampleDrawCanvas", (): void => {
  test("requires a WebGL2 context and copyFramebufferToTexture", (): void => {
    const { context } = packContext([]);
    const base: Parameters<typeof createDrawDownsampler>[0] = {
      capabilities: { isWebGL2: true },
      copyFramebufferToTexture: (): void => undefined,
      getContext: (): IDrawPixelPackContext => context,
    };
    assert.equal(createDrawDownsampler(base).enabled, true);
    assert.equal(createDrawDownsampler(base).context, context);
    assert.equal(
      createDrawDownsampler({ ...base, capabilities: { isWebGL2: false } })
        .enabled,
      false,
    );
    assert.equal(
      createDrawDownsampler({ ...base, capabilities: undefined }).enabled,
      false,
    );
    assert.equal(
      createDrawDownsampler({
        ...base,
        getContext: (): WebGLRenderingContext =>
          ({}) as WebGLRenderingContext,
      }).enabled,
      false,
    );
  });

  test("restores renderer state before the fence settles and reads factors 1 and 2", async (): Promise<void> => {
    const events: string[] = [];
    const pack = packContext(events);
    const state = rendererState(events, pack.context);
    const downsampler: IDrawDownsampler = createDrawDownsampler(state.renderer);
    const pending: Promise<Uint8Array> | undefined = downsampleDrawCanvas(
      downsampler,
      state.renderer,
      8,
      4,
      2,
    );
    assert.ok(pending !== undefined);
    // State is restored and the pack copy queued before the fence settles.
    assert.equal(state.autoClear, true);
    assert.equal(state.toneMapping, THREE.ACESFilmicToneMapping);
    assert.equal(state.exposure, 1.25);
    assert.equal(state.target, null);
    assert.deepEqual(events, [
      "resetState",
      "copy",
      "render",
      "create",
      "read 4x2",
      "fence",
      "flush",
    ]);
    pack.signal();
    const out2x: Uint8Array = await pending;
    assert.equal(out2x.length, 4 * 2 * 4);
    assert.equal(out2x[0], 42);

    // The next readback of the same size reuses the pooled pack buffer.
    const again: Promise<Uint8Array> | undefined = downsampleDrawCanvas(
      downsampler,
      state.renderer,
      8,
      4,
      2,
    );
    pack.signal();
    await again;
    assert.equal(pack.created(), 1);

    // Factor 1 replaces the pool with a buffer of the new size.
    const pending1x: Promise<Uint8Array> | undefined = downsampleDrawCanvas(
      downsampler,
      state.renderer,
      3,
      3,
      1,
    );
    pack.signal();
    const out1x: Uint8Array = await pending1x!;
    assert.equal(out1x.length, 3 * 3 * 4);
    assert.equal(pack.created(), 2);
    assert.equal(pack.deleted(), 1);
    disposeDrawDownsampler(downsampler);
    assert.equal(pack.deleted(), 2);
    assert.equal(
      downsampleDrawCanvas(downsampler, state.renderer, 4, 4, 2),
      undefined,
    );
  });

  test("releases the fence and pack when a later probe throws", async (): Promise<void> => {
    const events: string[] = [];
    const pack = packContext(events);
    const error: Error = new Error("Fence lost");
    let polls: number = 0;
    let freed: number = 0;
    pack.context.clientWaitSync = (): number => {
      if (++polls === 1) return pack.context.TIMEOUT_EXPIRED;
      throw error;
    };
    pack.context.deleteSync = (): void => {
      ++freed;
    };
    const state = rendererState(events, pack.context);
    const downsampler: IDrawDownsampler = createDrawDownsampler(state.renderer);
    try {
      await assert.rejects(
        readDrawTargetPixels(downsampler, pack.context, 2, 2, new Uint8Array(16)),
        error,
      );
      assert.equal(polls, 2);
      assert.equal(freed, 1);
      assert.equal(downsampler.packs.length, 1);
    } finally {
      disposeDrawDownsampler(downsampler);
    }
    assert.equal(pack.deleted(), 1);
  });

  test("lends overlapping readbacks distinct pack buffers and rejects a failed fence", async (): Promise<void> => {
    const events: string[] = [];
    const pack = packContext(events);
    const state = rendererState(events, pack.context);
    const downsampler: IDrawDownsampler = createDrawDownsampler(state.renderer);
    const first = downsampleDrawCanvas(downsampler, state.renderer, 4, 4, 1)!;
    const second = downsampleDrawCanvas(downsampler, state.renderer, 4, 4, 1)!;
    assert.equal(pack.created(), 2);
    pack.signal();
    await Promise.all([first, second]);
    assert.equal(downsampler.packs.length, 2);

    pack.fail();
    await assert.rejects(
      downsampleDrawCanvas(downsampler, state.renderer, 4, 4, 1)!,
      /The GPU failed the fence of a draw readback/,
    );
    assert.equal(downsampler.packs.length, 2);
    assert.equal(pack.created(), 2);
  });

  /**
   * Verify that a failed transfer leaves the next renderer call usable.
   */
  test("retires a refused submission and clears the pack binding on a failed copy", async (): Promise<void> => {
    const events: string[] = [];
    const pack: ReturnType<typeof packContext> = packContext(events);
    const fence: IDrawPixelPackContext["fenceSync"] = pack.context.fenceSync;
    let rejectFence: boolean = true;
    let rejectCopy: boolean = true;
    let bound: WebGLBuffer | null = null;
    pack.context.fenceSync = (condition: number, flags: number): WebGLSync | null =>
      rejectFence ? null : fence(condition, flags);
    pack.context.bindBuffer = (_target: number, buffer: WebGLBuffer | null): void => {
      bound = buffer;
    };
    pack.context.getBufferSubData = (_target: number, _offset: number, out: ArrayBufferView): void => {
      if (rejectCopy) throw new Error("destination copy failed");
      assert.ok(bound !== null && out instanceof Uint8Array);
      out.fill(42);
    };
    const state: ReturnType<typeof rendererState> = rendererState(events, pack.context);
    const downsampler: IDrawDownsampler = createDrawDownsampler(state.renderer);
    try {
      assert.throws(
        (): unknown => downsampleDrawCanvas(downsampler, state.renderer, 4, 4, 1),
        /refused a fence/u,
      );
      assert.equal(bound, null);
      assert.equal(pack.deleted(), 1);
      assert.equal(downsampler.packs.length, 0);
      rejectFence = false;
      pack.signal();
      await assert.rejects(
        downsampleDrawCanvas(downsampler, state.renderer, 4, 4, 1)!,
        /destination copy failed/u,
      );
      assert.equal(bound, null);
      rejectCopy = false;
      const retry: Uint8Array = await downsampleDrawCanvas(downsampler, state.renderer, 4, 4, 1)!;
      assert.equal(retry[0], 42);
      assert.equal(bound, null);
    } finally {
      disposeDrawDownsampler(downsampler);
    }
  });

  test("reads HALF_FLOAT samples into Uint16Array through readDrawTargetPixels", async (): Promise<void> => {
    const events: string[] = [];
    const pack = packContext(events);
    const types: number[] = [];
    const origRead: IDrawPixelPackContext["readPixels"] = pack.context.readPixels;
    pack.context.readPixels = ((
      x: number,
      y: number,
      width: number,
      height: number,
      format: number,
      type: number,
      offset: number,
    ): void => {
      types.push(type);
      origRead(x, y, width, height, format, type, offset);
    }) as IDrawPixelPackContext["readPixels"];
    const origCopy: IDrawPixelPackContext["getBufferSubData"] = pack.context.getBufferSubData;
    pack.context.getBufferSubData = (
      target: number,
      offset: number,
      out: ArrayBufferView,
    ): void => {
      if (out instanceof Uint16Array) out.fill(0x3c00);
      else origCopy(target, offset, out);
    };
    const state = rendererState(events, pack.context);
    const downsampler: IDrawDownsampler = createDrawDownsampler(state.renderer);
    try {
      const out: Uint16Array = new Uint16Array(2 * 2 * 4);
      const pending: Promise<Uint16Array> = readDrawTargetPixels(
        downsampler,
        pack.context,
        2,
        2,
        out,
      );
      pack.signal();
      const result: Uint16Array = await pending;
      assert.equal(result, out);
      assert.equal(result[0], 0x3c00);
      assert.deepEqual(types, [0x140b]);
      assert.equal(downsampler.deepPackBytes, 2 * 2 * 4 * 2);

      // Alternating 8-bit and half-float readbacks keep separate PBO pools without thrashing.
      const out8: Uint8Array = new Uint8Array(2 * 2 * 4);
      const pending8: Promise<Uint8Array> = readDrawTargetPixels(
        downsampler,
        pack.context,
        2,
        2,
        out8,
      );
      pack.signal();
      await pending8;
      assert.equal(pack.created(), 2);
      assert.equal(pack.deleted(), 0);

      const pending16Again: Promise<Uint16Array> = readDrawTargetPixels(
        downsampler,
        pack.context,
        2,
        2,
        out,
      );
      pack.signal();
      await pending16Again;
      assert.equal(pack.created(), 2);
      assert.equal(pack.deleted(), 0);
    } finally {
      disposeDrawDownsampler(downsampler);
    }
    assert.equal(pack.deleted(), 2);
  });

  test("downsamples RGBA16F targets on the GPU into outWidth x outHeight half-float readbacks and disposes resources", async (): Promise<void> => {
    const events: string[] = [];
    const pack = packContext(events);
    const types: number[] = [];
    const origRead: IDrawPixelPackContext["readPixels"] = pack.context.readPixels;
    pack.context.readPixels = ((
      x: number,
      y: number,
      width: number,
      height: number,
      format: number,
      type: number,
      offset: number,
    ): void => {
      types.push(type);
      origRead(x, y, width, height, format, type, offset);
    }) as IDrawPixelPackContext["readPixels"];
    const origCopy: IDrawPixelPackContext["getBufferSubData"] =
      pack.context.getBufferSubData;
    pack.context.getBufferSubData = (
      target: number,
      offset: number,
      out: ArrayBufferView,
    ): void => {
      if (out instanceof Uint16Array) out.fill(0x3c00);
      else origCopy(target, offset, out);
    };
    const state = rendererState(events, pack.context);
    const downsampler: IDrawDownsampler = createDrawDownsampler(state.renderer);
    const source: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(4, 4, {
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType,
    });
    state.target = source;
    try {
      const readBuffer: Uint16Array = new Uint16Array(2 * 2 * 4);
      const pending: Promise<Uint16Array> | undefined = downsampleDeepTarget(
        downsampler,
        state.renderer,
        source,
        4,
        4,
        2,
        false,
        readBuffer,
      );
      assert.ok(pending !== undefined);
      // Renderer state (including the active deep render target) is restored before awaiting the fence.
      assert.equal(state.target, source);
      assert.equal(state.autoClear, true);
      assert.equal(state.toneMapping, THREE.ACESFilmicToneMapping);
      assert.equal(state.exposure, 1.25);
      assert.equal(downsampler.deepOutTarget?.width, 2);
      assert.equal(downsampler.deepOutTarget?.height, 2);
      assert.equal(downsampler.deepOutTarget?.texture.type, THREE.HalfFloatType);
      assert.equal(downsampler.deepMaterial?.uniforms.factor?.value, 2);
      assert.equal(downsampler.deepMaterial?.uniforms.premultiplied?.value, 0);
      assert.deepEqual(types, [0x140b]);
      assert.ok(events.includes("read 2x2"), events.join(","));

      pack.signal();
      const first: Uint16Array = await pending;
      assert.equal(first, readBuffer);
      assert.equal(first[0], 0x3c00);

      // Second call at the same output dimensions reuses deepOutTarget, deepMaterial, and deep PBO.
      const outTarget: THREE.WebGLRenderTarget | undefined = downsampler.deepOutTarget;
      const material: THREE.RawShaderMaterial | undefined = downsampler.deepMaterial;
      const again: Promise<Uint16Array> | undefined = downsampleDeepTarget(
        downsampler,
        state.renderer,
        source,
        4,
        4,
        2,
        true,
        readBuffer,
      );
      assert.ok(again !== undefined);
      assert.equal(downsampler.deepOutTarget, outTarget);
      assert.equal(downsampler.deepMaterial, material);
      assert.equal(downsampler.deepMaterial?.uniforms.premultiplied?.value, 1);
      assert.equal(pack.created(), 1);
      pack.signal();
      await again;
    } finally {
      disposeDrawDownsampler(downsampler);
      source.dispose();
    }
    assert.equal(downsampler.deepOutTarget, undefined);
    assert.equal(downsampler.deepMaterial, undefined);
    assert.equal(downsampler.deepGeometry, undefined);
    assert.equal(downsampler.deepReadBuffers?.length, 0);
    assert.equal(downsampler.deepReadLength, 0);
    assert.equal(pack.deleted(), 1);
  });
});

function packContext(events: string[]): {
  context: IDrawPixelPackContext;
  signal: () => void;
  fail: () => void;
  created: () => number;
  deleted: () => number;
} {
  let status: number = 0x911b; // TIMEOUT_EXPIRED
  let created: number = 0;
  let deleted: number = 0;
  const context: IDrawPixelPackContext = {
    PIXEL_PACK_BUFFER: 0x88eb,
    STREAM_READ: 0x88e1,
    RGBA: 0x1908,
    UNSIGNED_BYTE: 0x1401,
    SYNC_GPU_COMMANDS_COMPLETE: 0x9117,
    SYNC_FLUSH_COMMANDS_BIT: 0x1,
    TIMEOUT_EXPIRED: 0x911b,
    WAIT_FAILED: 0x911d,
    createBuffer: (): WebGLBuffer => {
      ++created;
      events.push("create");
      return {} as WebGLBuffer;
    },
    deleteBuffer: (): void => {
      ++deleted;
    },
    bindBuffer: (): void => undefined,
    bufferData: (): void => undefined,
    readPixels: (_x: number, _y: number, width: number, height: number): void => {
      events.push(`read ${width}x${height}`);
    },
    getBufferSubData: (
      _target: number,
      _offset: number,
      out: ArrayBufferView,
    ): void => {
      if (out instanceof Uint8Array) out.fill(42);
    },
    fenceSync: (): WebGLSync => {
      events.push("fence");
      return {} as WebGLSync;
    },
    clientWaitSync: (): number => status,
    deleteSync: (): void => undefined,
    flush: (): void => {
      events.push("flush");
    },
  } as unknown as IDrawPixelPackContext;
  return {
    context,
    signal: (): void => {
      status = 0x911c; // CONDITION_SATISFIED
    },
    fail: (): void => {
      status = 0x911d;
    },
    created: (): number => created,
    deleted: (): number => deleted,
  };
}

function rendererState(events: string[], pack: IDrawPixelPackContext) {
  const state = {
    autoClear: true,
    toneMapping: THREE.ACESFilmicToneMapping as THREE.ToneMapping,
    exposure: 1.25,
    target: null as THREE.WebGLRenderTarget | null,
    renderer: undefined as unknown as Parameters<typeof downsampleDrawCanvas>[1] &
      Parameters<typeof createDrawDownsampler>[0],
  };
  const viewport: THREE.Vector4 = new THREE.Vector4(0, 0, 8, 8);
  const scissor: THREE.Vector4 = new THREE.Vector4(0, 0, 8, 8);
  let scissorTest: boolean = false;
  const framebuffer: IAutoMovieRenderFramebufferContext = {
    SCISSOR_BOX: 0x0c10,
    SCISSOR_TEST: 0x0c11,
    getParameter: (): number[] => [0, 0, 8, 8],
    isEnabled: (): boolean => scissorTest,
  };
  const context = { ...framebuffer, ...pack } as IAutoMovieRenderFramebufferContext &
    IDrawPixelPackContext;
  state.renderer = {
    capabilities: { isWebGL2: true },
    get autoClear(): boolean {
      return state.autoClear;
    },
    set autoClear(value: boolean) {
      state.autoClear = value;
    },
    get toneMapping(): THREE.ToneMapping {
      return state.toneMapping;
    },
    set toneMapping(value: THREE.ToneMapping) {
      state.toneMapping = value;
    },
    get toneMappingExposure(): number {
      return state.exposure;
    },
    set toneMappingExposure(value: number) {
      state.exposure = value;
    },
    getRenderTarget: (): THREE.WebGLRenderTarget | null => state.target,
    getActiveCubeFace: (): number => 0,
    getActiveMipmapLevel: (): number => 0,
    setRenderTarget: (target: THREE.WebGLRenderTarget | null): void => {
      state.target = target;
    },
    getViewport: (target: THREE.Vector4): THREE.Vector4 => target.copy(viewport),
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
    getScissor: (target: THREE.Vector4): THREE.Vector4 => target.copy(scissor),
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
    resetState: (): void => {
      events.push("resetState");
    },
    copyFramebufferToTexture: (): void => {
      events.push("copy");
    },
    render: (): void => {
      events.push("render");
    },
  };
  return state;
}
