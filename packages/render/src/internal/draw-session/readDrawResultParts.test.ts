import assert from "node:assert/strict";
import type {
  IAutoMovieDrawCall,
  IAutoMovieInspectionLabelPlacement,
} from "@automovie/interface";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderFramebufferContext } from "../../scene/viewer/IAutoMovieRenderFramebufferContext";
import type { IAutoMovieRenderInspectionHandle } from "../../scene/inspection/IAutoMovieRenderInspectionHandle";
import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { parseInspectionRequest } from "../inspection-identity/parseInspectionRequest";
import { packDrawPixels } from "../raster-processing/packDrawPixels";
import { packHalfFloatPixels } from "../raster-processing/packHalfFloatPixels";
import { packSrgbBytesToDeep } from "../raster-processing/packSrgbBytesToDeep";
import type { IDrawDownsampler } from "./IDrawDownsampler";
import type { IDrawPixelPackContext } from "./IDrawPixelPackContext";
import type { IReadDrawResultParts } from "./IReadDrawResultParts";
import type { IReadDrawResultProps } from "./IReadDrawResultProps";
import { createDrawDownsampler } from "./createDrawDownsampler";
import { disposeDrawDownsampler } from "./disposeDrawDownsampler";
import { readDrawResultParts } from "./readDrawResultParts";

describe("readDrawResultParts", (): void => {
  function readU16LE(bytes: Uint8Array, offset: number): number {
    return bytes[offset]! | (bytes[offset + 1]! << 8);
  }

  function makeProps(
    pixels: Uint8Array,
    readTypes: number[],
    overrides: Partial<IReadDrawResultProps> = {},
  ): IReadDrawResultProps {
    const context: Pick<
      WebGL2RenderingContext,
      "RGBA" | "UNSIGNED_BYTE" | "HALF_FLOAT" | "readPixels"
    > = {
      RGBA: 0x1908,
      UNSIGNED_BYTE: 0x1401,
      HALF_FLOAT: 0x140b,
      readPixels: ((
        _x: number,
        _y: number,
        _width: number,
        _height: number,
        _format: number,
        type: number,
        dst: ArrayBufferView | number | null,
      ): void => {
        readTypes.push(type);
        if (dst instanceof Uint8Array) dst.set(pixels);
      }) as WebGL2RenderingContext["readPixels"],
    };
    const renderer: THREE.WebGLRenderer = {
      getContext: (): WebGL2RenderingContext =>
        context as WebGL2RenderingContext,
    } as unknown as THREE.WebGLRenderer;
    const call: IAutoMovieDrawCall = {
      seconds: 0,
      view: "front",
      request: parseInspectionRequest((): undefined => undefined),
      width: 2,
      height: 1,
      frame: [0],
      scale: 1,
    };
    const handle: IAutoMovieRenderInspectionHandle = {
      effects: 0,
      legend: [],
      selected: [],
      update: (): void => undefined,
      shade: (): void => undefined,
      resize: (): void => undefined,
      labels: (): IAutoMovieInspectionLabelPlacement => ({
        labels: [],
        dropped: [],
      }),
      bounds: (): null => null,
      restore: (): void => undefined,
    };
    const pass: IAutoMovieRenderPass = {
      id: "beauty",
      label: "Beauty",
      description: "Beauty pass",
      parameters: [],
      apply: (): IAutoMovieRenderModeHandle => ({
        mode: "beauty",
        effects: 0,
        semantic: null,
        restore: (): void => undefined,
      }),
    };
    return {
      renderer,
      call,
      width: 2,
      height: 1,
      factor: 1,
      handle,
      diagnosticLegend: [],
      scene: new THREE.Scene(),
      resolved: {
        camera: new THREE.PerspectiveCamera(),
        record: {
          view: "front",
          projection: "perspective",
          position: { x: 0, y: 0, z: 5 },
          target: { x: 0, y: 0, z: 0 },
          up: { x: 0, y: 1, z: 0 },
          fovDeg: 50,
          metresPerPixel: null,
          near: 0.1,
          far: 100,
        },
      },
      pass,
      diagnostics: undefined,
      picks: undefined,
      tracked: undefined,
      motionTrails: undefined,
      voices: undefined,
      filmCameras: undefined,
      ...overrides,
    };
  }

  test("encodes 8-bit sRGB canvas readback via packSrgbBytesToDeep when deep is pq and halfFloatBound is absent or false", async (): Promise<void> => {
    const srgbBytes: Uint8Array = Uint8Array.from([
      255, 255, 255, 255,
      128, 64, 32, 200,
    ]);
    const expected: Uint8Array = packSrgbBytesToDeep(
      packDrawPixels(srgbBytes, 2, 1, 1),
      "pq",
    );

    for (const halfFloatBound of [undefined, false] as const) {
      const readTypes: number[] = [];
      const packedBuffer: Uint8Array = new Uint8Array(16);
      const result: IReadDrawResultParts = await readDrawResultParts(
        makeProps(srgbBytes, readTypes, {
          deep: "pq",
          ...(halfFloatBound === undefined ? {} : { halfFloatBound }),
          packedBuffer,
        }),
      );
      assert.deepEqual(readTypes, [0x1401]);
      assert.equal(result.rawPixels, packedBuffer);
      assert.deepEqual(result.rawPixels, expected);
      // Diffuse white (sRGB 255 -> 203 cd/m²) encodes near 58% PQ, never raw-widened 65535.
      const whiteR: number = readU16LE(result.rawPixels, 0);
      assert.ok(whiteR > 37_000 && whiteR < 39_000, `unexpected PQ white ${whiteR}`);
      assert.equal(readU16LE(result.rawPixels, 6), 65_535);
    }
  });

  test("uses GPU deep downsampling and pools Uint16Array readback buffers across HDR frames", async (): Promise<void> => {
    // 2x1 output from 4x2 supersampled deep target (factor = 2): GPU reads 2x1 half-floats instead of 4x2.
    const downsampledHalves: Uint16Array = Uint16Array.from(
      [1, 1, 1, 1, 5, 2.5, 0.5, 1],
      (v: number): number => THREE.DataUtils.toHalfFloat(v),
    );
    const readDims: string[] = [];
    const seenBuffers: Uint16Array[] = [];
    let currentTarget: THREE.WebGLRenderTarget | null = null;
    const viewport: THREE.Vector4 = new THREE.Vector4(0, 0, 4, 2);
    const scissor: THREE.Vector4 = new THREE.Vector4(0, 0, 4, 2);
    let scissorTest: boolean = false;
    const pack: IDrawPixelPackContext & IAutoMovieRenderFramebufferContext = {
      SCISSOR_BOX: 0x0c10,
      SCISSOR_TEST: 0x0c11,
      getParameter: (): number[] => [0, 0, 4, 2],
      isEnabled: (): boolean => scissorTest,
      PIXEL_PACK_BUFFER: 0x88eb,
      STREAM_READ: 0x88e1,
      RGBA: 0x1908,
      UNSIGNED_BYTE: 0x1401,
      HALF_FLOAT: 0x140b,
      SYNC_GPU_COMMANDS_COMPLETE: 0x9117,
      SYNC_FLUSH_COMMANDS_BIT: 0x1,
      TIMEOUT_EXPIRED: 0x911b,
      WAIT_FAILED: 0x911d,
      createBuffer: (): WebGLBuffer => ({}) as WebGLBuffer,
      deleteBuffer: (): void => undefined,
      bindBuffer: (): void => undefined,
      bufferData: (): void => undefined,
      readPixels: ((
        _x: number,
        _y: number,
        width: number,
        height: number,
      ): void => {
        readDims.push(`${width}x${height}`);
      }) as IDrawPixelPackContext["readPixels"],
      getBufferSubData: (
        _target: number,
        _offset: number,
        out: ArrayBufferView,
      ): void => {
        if (out instanceof Uint16Array) {
          seenBuffers.push(out);
          out.set(downsampledHalves);
        }
      },
      fenceSync: (): WebGLSync => ({}) as WebGLSync,
      clientWaitSync: (): number => 0x911c,
      deleteSync: (): void => undefined,
      flush: (): void => undefined,
    } as unknown as IDrawPixelPackContext & IAutoMovieRenderFramebufferContext;

    const renderer: THREE.WebGLRenderer = {
      capabilities: { isWebGL2: true },
      autoClear: true,
      toneMapping: THREE.NoToneMapping,
      toneMappingExposure: 1,
      getRenderTarget: (): THREE.WebGLRenderTarget | null => currentTarget,
      getActiveCubeFace: (): number => 0,
      getActiveMipmapLevel: (): number => 0,
      setRenderTarget: (target: THREE.WebGLRenderTarget | null): void => {
        currentTarget = target;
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
      getContext: () => pack,
      copyFramebufferToTexture: (): void => undefined,
      render: (): void => undefined,
    } as unknown as THREE.WebGLRenderer;

    const downsampler: IDrawDownsampler = createDrawDownsampler(renderer);
    downsampler.deepTarget = new THREE.WebGLRenderTarget(4, 2, {
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType,
    });
    downsampler.deepWidth = 4;
    downsampler.deepHeight = 2;
    currentTarget = downsampler.deepTarget;

    try {
      const pqExpected: Uint8Array = packHalfFloatPixels(
        downsampledHalves,
        2,
        1,
        1,
        "pq",
        false,
      );
      const hlgExpected: Uint8Array = packHalfFloatPixels(
        downsampledHalves,
        2,
        1,
        1,
        "hlg",
        false,
      );
      const baseProps: IReadDrawResultProps = makeProps(new Uint8Array(0), [], {
        renderer,
        width: 4,
        height: 2,
        factor: 2,
        deep: "pq",
        halfFloatBound: true,
        downsampler,
      });

      const pqCodes = (): Int32Array | undefined => downsampler.pqCodes;
      const hlgCodes = (): Int32Array | undefined => downsampler.hlgNeutralCodes;

      const first: IReadDrawResultParts = await readDrawResultParts(baseProps);
      assert.deepEqual(first.rawPixels, pqExpected);
      assert.deepEqual(readDims, ["2x1"]);
      assert.equal(downsampler.deepReadBuffers?.length, 1);
      // R-01: PQ allocates pqCodes lazily and leaves hlgNeutralCodes unallocated.
      assert.ok(pqCodes() instanceof Int32Array);
      assert.equal(hlgCodes(), undefined);

      const second: IReadDrawResultParts = await readDrawResultParts({
        ...baseProps,
        deep: "hlg",
      });
      assert.deepEqual(second.rawPixels, hlgExpected);
      assert.deepEqual(readDims, ["2x1", "2x1"]);
      assert.ok(hlgCodes() instanceof Int32Array);
      // The exact same pooled Uint16Array is reused on the second frame.
      assert.equal(seenBuffers.length, 2);
      assert.equal(seenBuffers[1], seenBuffers[0]);
      assert.equal(downsampler.deepReadBuffers?.length, 1);

      // If state restoration throws after readDrawTargetPixels already queued
      // an async PBO copy, the in-flight buffer must be retired (never pooled
      // while getBufferSubData still holds a reference to it).
      const inFlightBuffer: Uint16Array = downsampler.deepReadBuffers![0]!;
      let fenceReady: boolean = false;
      const origWait: IDrawPixelPackContext["clientWaitSync"] = pack.clientWaitSync;
      pack.clientWaitSync = (): number => (fenceReady ? 0x911c : 0x911b);
      let failRestore: boolean = false;
      const origSetTarget: THREE.WebGLRenderer["setRenderTarget"] =
        renderer.setRenderTarget;
      renderer.setRenderTarget = (target: THREE.WebGLRenderTarget | null): void => {
        if (failRestore && target === downsampler.deepTarget)
          throw new Error("restore framebuffer failed");
        origSetTarget(target);
      };
      failRestore = true;
      await assert.rejects(
        async (): Promise<IReadDrawResultParts> => readDrawResultParts(baseProps),
        /restore framebuffer failed/u,
      );
      failRestore = false;
      // The in-flight buffer must NOT be back in the pool while the PBO transfer is pending.
      assert.equal(downsampler.deepReadBuffers?.length, 0);

      // A subsequent frame allocates a distinct buffer instead of aliasing `inFlightBuffer`.
      fenceReady = true;
      const recovered: IReadDrawResultParts = await readDrawResultParts(baseProps);
      assert.deepEqual(recovered.rawPixels, pqExpected);
      assert.equal(downsampler.deepReadBuffers?.length, 1);
      assert.notEqual(downsampler.deepReadBuffers![0], inFlightBuffer);
      pack.clientWaitSync = origWait;
      renderer.setRenderTarget = origSetTarget;
    } finally {
      disposeDrawDownsampler(downsampler);
    }
    assert.equal(downsampler.deepReadBuffers?.length, 0);
    assert.equal(downsampler.pqCodes, undefined);
    assert.equal(downsampler.hlgNeutralCodes, undefined);
    assert.equal(downsampler.srgbPqCodes, undefined);
    assert.equal(downsampler.srgbHlgNeutralCodes, undefined);
  });

  test("skips 256 KB PQ LUT allocation for srgb and hlg deep reads and reuses lazy LUT on flipY factor-1 PQ reads", async (): Promise<void> => {
    const halves: Uint16Array = Uint16Array.from(
      [1, 1, 1, 1, 2, 2, 2, 1],
      (v: number): number => THREE.DataUtils.toHalfFloat(v),
    );
    const context: Pick<
      WebGL2RenderingContext,
      "RGBA" | "UNSIGNED_BYTE" | "HALF_FLOAT" | "readPixels"
    > = {
      RGBA: 0x1908,
      UNSIGNED_BYTE: 0x1401,
      HALF_FLOAT: 0x140b,
      readPixels: ((
        _x: number,
        _y: number,
        _w: number,
        _h: number,
        _f: number,
        _t: number,
        dst: ArrayBufferView | number | null,
      ): void => {
        if (dst instanceof Uint16Array) dst.set(halves);
      }) as WebGL2RenderingContext["readPixels"],
    };
    const renderer: THREE.WebGLRenderer = {
      capabilities: { isWebGL2: false },
      getContext: () => context,
    } as unknown as THREE.WebGLRenderer;
    const downsampler: IDrawDownsampler = createDrawDownsampler(renderer);
    const pqCodes = (): Int32Array | undefined => downsampler.pqCodes;
    const hlgCodes = (): Int32Array | undefined => downsampler.hlgNeutralCodes;
    try {
      // sRGB deep read must allocate neither pqCodes nor hlgNeutralCodes.
      const srgbResult: IReadDrawResultParts = await readDrawResultParts(
        makeProps(new Uint8Array(0), [], {
          renderer,
          deep: "srgb",
          halfFloatBound: true,
          downsampler,
        }),
      );
      assert.deepEqual(
        srgbResult.rawPixels,
        packHalfFloatPixels(halves, 2, 1, 1, "srgb", true),
      );
      assert.equal(pqCodes(), undefined);
      assert.equal(hlgCodes(), undefined);

      // HLG deep read allocates hlgNeutralCodes only, never the 256 KB pqCodes table.
      const hlgResult: IReadDrawResultParts = await readDrawResultParts(
        makeProps(new Uint8Array(0), [], {
          renderer,
          deep: "hlg",
          halfFloatBound: true,
          downsampler,
        }),
      );
      assert.deepEqual(
        hlgResult.rawPixels,
        packHalfFloatPixels(halves, 2, 1, 1, "hlg", true),
      );
      assert.equal(pqCodes(), undefined);
      assert.ok(hlgCodes() instanceof Int32Array);

      // Positive control: PQ factor-1 flipY read lazily allocates pqCodes and
      // populates only the 2 distinct half-float values present (0 new writes on repeat).
      const pqFirst: IReadDrawResultParts = await readDrawResultParts(
        makeProps(new Uint8Array(0), [], {
          renderer,
          deep: "pq",
          halfFloatBound: true,
          downsampler,
        }),
      );
      assert.deepEqual(
        pqFirst.rawPixels,
        packHalfFloatPixels(halves, 2, 1, 1, "pq", true),
      );
      const originalTable: Int32Array | undefined = pqCodes();
      assert.ok(originalTable instanceof Int32Array);
      let populated: number = 0;
      for (let i: number = 0; i < originalTable.length; ++i)
        if (originalTable[i] !== -1) ++populated;
      assert.equal(populated, 2);

      let repeatWrites: number = 0;
      downsampler.pqCodes = new Proxy(originalTable, {
        get: (target, prop) => Reflect.get(target, prop, target),
        set(target, prop, value): boolean {
          if (typeof prop === "string" && /^\d+$/u.test(prop)) ++repeatWrites;
          return Reflect.set(target, prop, value);
        },
      });
      const pqSecond: IReadDrawResultParts = await readDrawResultParts(
        makeProps(new Uint8Array(0), [], {
          renderer,
          deep: "pq",
          halfFloatBound: true,
          downsampler,
        }),
      );
      downsampler.pqCodes = originalTable;
      assert.deepEqual(pqSecond.rawPixels, pqFirst.rawPixels);
      assert.equal(repeatWrites, 0);
    } finally {
      disposeDrawDownsampler(downsampler);
    }
    assert.equal(pqCodes(), undefined);
    assert.equal(hlgCodes(), undefined);
  });

  test("reuses supplied deepReadBuffer in synchronous half-float fallback", async (): Promise<void> => {
    const halves: Uint16Array = Uint16Array.from(
      [1, 1, 1, 1, 3, 1.5, 0.5, 1],
      (v: number): number => THREE.DataUtils.toHalfFloat(v),
    );
    const readTypes: number[] = [];
    const props: IReadDrawResultProps = makeProps(new Uint8Array(0), readTypes, {
      deep: "pq",
      halfFloatBound: true,
    });
    const origContext: WebGL2RenderingContext =
      props.renderer.getContext() as WebGL2RenderingContext;
    origContext.readPixels = ((
      _x: number,
      _y: number,
      _w: number,
      _h: number,
      _f: number,
      type: number,
      dst: ArrayBufferView | number | null,
    ): void => {
      readTypes.push(type);
      if (dst instanceof Uint16Array) dst.set(halves);
    }) as WebGL2RenderingContext["readPixels"];

    const first: IReadDrawResultParts = await readDrawResultParts(props);
    assert.ok(first.deepReadBuffer instanceof Uint16Array);
    assert.deepEqual(readTypes, [0x140b]);
    const second: IReadDrawResultParts = await readDrawResultParts({
      ...props,
      deepReadBuffer: first.deepReadBuffer,
    });
    assert.equal(second.deepReadBuffer, first.deepReadBuffer);
    assert.deepEqual(
      second.rawPixels,
      packHalfFloatPixels(halves, 2, 1, 1, "pq", true),
    );
  });
});
