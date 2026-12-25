import assert from "node:assert/strict";
import type {
  IAutoMovieDrawCall,
  IAutoMovieInspectionLabelPlacement,
} from "@automovie/interface";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderInspectionHandle } from "../../scene/inspection/IAutoMovieRenderInspectionHandle";
import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { parseInspectionRequest } from "../inspection-identity/parseInspectionRequest";
import { packDrawPixels } from "../raster-processing/packDrawPixels";
import { packSrgbBytesToDeep } from "../raster-processing/packSrgbBytesToDeep";
import type { IReadDrawResultParts } from "./IReadDrawResultParts";
import type { IReadDrawResultProps } from "./IReadDrawResultProps";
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
});
