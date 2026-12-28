import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { ILandmarkFigure } from "./ILandmarkFigure";
import type { ILandmarkFrame } from "./ILandmarkFrame";
import type { ILandmarkScratch } from "./ILandmarkScratch";
import { createLandmarkScratch } from "./createLandmarkScratch";
import { disposeLandmarkScratch } from "./disposeLandmarkScratch";
import { drawLandmarks } from "./drawLandmarks";

function fakeRenderer(): {
  renders: [object, object][];
  target: THREE.WebGLRenderTarget | null;
  viewport: THREE.Vector4;
} & ILandmarkFrame["renderer"] {
  const state = {
    autoClear: true,
    target: null as THREE.WebGLRenderTarget | null,
    viewport: new THREE.Vector4(0, 0, 640, 360),
    scissor: new THREE.Vector4(0, 0, 640, 360),
    scissorTest: false,
    renders: [] as [object, object][],
  };
  const gl = {
    SCISSOR_BOX: 1,
    SCISSOR_TEST: 2,
    getParameter: (): number[] => [0, 0, 640, 360],
    isEnabled: (): boolean => false,
  };
  return Object.assign(state, {
    getContext: (): typeof gl => gl,
    getRenderTarget: (): THREE.WebGLRenderTarget | null => state.target,
    setRenderTarget: (target: THREE.WebGLRenderTarget | null): void => {
      state.target = target;
    },
    getActiveCubeFace: (): number => 0,
    getActiveMipmapLevel: (): number => 0,
    getViewport: (v: THREE.Vector4): THREE.Vector4 => v.copy(state.viewport),
    setViewport: (
      v: THREE.Vector4 | number,
      y?: number,
      w?: number,
      h?: number,
    ): void => {
      if (v instanceof THREE.Vector4) state.viewport.copy(v);
      else state.viewport.set(v, y ?? 0, w ?? 0, h ?? 0);
    },
    getScissor: (v: THREE.Vector4): THREE.Vector4 => v.copy(state.scissor),
    setScissor: (v: THREE.Vector4): void => {
      state.scissor.copy(v);
    },
    getScissorTest: (): boolean => state.scissorTest,
    setScissorTest: (test: boolean): void => {
      state.scissorTest = test;
    },
    getCurrentViewport: (v: THREE.Vector4): THREE.Vector4 =>
      v.copy(state.viewport),
    resetState: (): void => {},
    render: (scene: object, camera: object): void => {
      state.renders.push([scene, camera]);
    },
  }) as never;
}

function frame(renderer: ILandmarkFrame["renderer"] = fakeRenderer()): ILandmarkFrame {
  return {
    renderer,
    scene: new THREE.Scene(),
    camera: new THREE.PerspectiveCamera(),
    width: 640,
    height: 360,
  };
}

const RED: readonly [number, number, number] = [1, 0, 0];
const BLUE: readonly [number, number, number] = [0, 0, 1];
const BAR: ILandmarkFigure["set"] = {
  height: 180,
  layers: [
    [{ type: "line", from: "a", to: "b", width: 10, color: RED }],
    [{ type: "disc", at: "a", radius: 5, color: BLUE }],
  ],
};

describe("drawLandmarks", (): void => {
  test("draws the layers of every figure in turn, each by its own set and the picture's height", (): void => {
    const scratch: ILandmarkScratch = createLandmarkScratch();
    const renderer = fakeRenderer();
    const drawn: ILandmarkFrame = frame(renderer);
    drawLandmarks(scratch, drawn, (): ILandmarkFigure[] => [
      { set: BAR, points: new Map([["a", { x: 100, y: 100 }], ["b", { x: 200, y: 100 }]]) },
      // Without its other end a line is left out, and the point stays.
      { set: BAR, points: new Map([["a", { x: 300, y: 100 }]]) },
      // A set of one layer beside one of two.
      {
        set: { layers: [[{ type: "disc", at: "a", radius: 5, color: RED }]] },
        points: new Map([["a", { x: 400, y: 100 }]]),
      },
    ]);
    assert.deepEqual(
      renderer.renders.map(([scene]): object => scene),
      [drawn.scene, scratch.scene],
    );
    assert.deepEqual(renderer.viewport.toArray(), [0, 0, 640, 360]);
    const circle: number = 24 * 3;
    const count: number = scratch.geometry!.drawRange.count;
    assert.equal(count, 6 + 3 * circle);
    const rgb: Float32Array = scratch.rgb!.array as Float32Array;
    for (let i = 0; i < count; i++)
      assert.deepEqual([...rgb.subarray(i * 3, i * 3 + 3)], i < 6 + circle ? RED : BLUE);
    const xy: Float32Array = scratch.xy!.array as Float32Array;
    function rows(from: number, to: number): number[] {
      const y: number[] = Array.from(
        { length: to - from },
        (_: unknown, i: number): number =>
          Math.round((1 - xy[(from + i) * 2 + 1]!) * 180 * 1000) / 1000,
      );
      return [Math.min(...y), Math.max(...y)];
    }
    // Twice the height the sizes hold at: a bar 20 px wide, a circle 10 px round.
    assert.deepEqual(rows(0, 6), [90, 110]);
    assert.deepEqual(rows(6 + circle, 6 + 2 * circle), [90, 110]);
    // Without a height the size is that of the set.
    assert.deepEqual(rows(6, 6 + circle), [95, 105]);
  });

  test("grows for a crowd and keeps what it wrote", (): void => {
    const scratch: ILandmarkScratch = createLandmarkScratch();
    drawLandmarks(scratch, frame(), (): ILandmarkFigure[] =>
      Array.from({ length: 1000 }, (): ILandmarkFigure => ({
        set: BAR, points: new Map([["a", { x: 100, y: 100 }]]),
      })),
    );
    const count: number = scratch.geometry!.drawRange.count;
    assert.equal(count, 1000 * 24 * 3);
    assert.ok(scratch.xy!.count >= count);
    assert.notEqual((scratch.xy!.array as Float32Array)[count * 2 - 1], 0);
  });

  test("draws the bare scene without figures and refuses a disposed scratch", (): void => {
    const scratch: ILandmarkScratch = createLandmarkScratch();
    drawLandmarks(scratch, frame(), (): ILandmarkFigure[] => []);
    assert.equal(scratch.geometry!.drawRange.count, 0);
    disposeLandmarkScratch(scratch);
    assert.throws(
      (): void => drawLandmarks(scratch, frame(), (): ILandmarkFigure[] => []),
      /disposed/u,
    );
  });

  test("queues only the written landmark range for GPU upload and skips empty uploads", (): void => {
    const scratch: ILandmarkScratch = createLandmarkScratch();
    const renderer = fakeRenderer();
    drawLandmarks(scratch, frame(renderer), (): ILandmarkFigure[] => [
      { set: BAR, points: new Map([["a", { x: 100, y: 100 }], ["b", { x: 200, y: 100 }]]) },
    ]);
    const count: number = scratch.geometry!.drawRange.count;
    assert.equal(count, 6 + 24 * 3);
    assert.deepEqual(scratch.xy!.updateRanges, [{ start: 0, count: count * 2 }]);
    assert.deepEqual(scratch.rgb!.updateRanges, [{ start: 0, count: count * 3 }]);
    scratch.xy!.onUploadCallback();
    scratch.rgb!.onUploadCallback();
    assert.deepEqual(scratch.xy!.updateRanges, []);
    assert.deepEqual(scratch.rgb!.updateRanges, []);

    const xyVersion: number = scratch.xy!.version;
    const rgbVersion: number = scratch.rgb!.version;
    drawLandmarks(scratch, frame(renderer), (): ILandmarkFigure[] => []);
    assert.equal(scratch.geometry!.drawRange.count, 0);
    assert.equal(scratch.xy!.version, xyVersion);
    assert.equal(scratch.rgb!.version, rgbVersion);
    assert.deepEqual(scratch.xy!.updateRanges, []);
    assert.deepEqual(scratch.rgb!.updateRanges, []);
    disposeLandmarkScratch(scratch);
  });
});
