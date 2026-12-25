import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderFramebufferContext } from "../../scene/viewer/IAutoMovieRenderFramebufferContext";
import { FLOW_TEXTURE_SIZE } from "./FLOW_TEXTURE_SIZE";
import { FLOW_UNKNOWN } from "./FLOW_UNKNOWN";
import type { IFlowFrame } from "./IFlowFrame";
import type { IFlowState } from "./IFlowState";
import { createFlowState } from "./createFlowState";
import { disposeFlowState } from "./disposeFlowState";
import { measureForwardFlow } from "./measureForwardFlow";

describe("measureForwardFlow buffer pooling", (): void => {
  function mockRenderer(
    onRead: (buffer: Float32Array) => void,
  ): THREE.WebGLRenderer {
    let target: THREE.WebGLRenderTarget | null = null;
    const viewport: THREE.Vector4 = new THREE.Vector4(0, 0, 4, 4);
    const scissor: THREE.Vector4 = new THREE.Vector4(0, 0, 4, 4);
    let scissorTest: boolean = false;
    const clearColor: THREE.Color = new THREE.Color(0x000000);
    let clearAlpha: number = 1;
    const context: IAutoMovieRenderFramebufferContext = {
      SCISSOR_BOX: 0x0c10,
      SCISSOR_TEST: 0x0c11,
      getParameter: (): number[] => [0, 0, 4, 4],
      isEnabled: (): boolean => scissorTest,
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
      getContext: (): IAutoMovieRenderFramebufferContext => context,
      render: (): void => undefined,
      readRenderTargetPixels: (
        _target: THREE.WebGLRenderTarget,
        _x: number,
        _y: number,
        _w: number,
        _h: number,
        buffer: Float32Array,
      ): void => {
        onRead(buffer);
      },
    } as unknown as THREE.WebGLRenderer;
  }

  function makeFrame(
    state: IFlowState,
    slot: 0 | 1,
    mesh: THREE.Mesh,
    width: number,
    height: number,
    copies: number,
  ): IFlowFrame {
    return {
      width,
      height,
      shot: "a:1",
      camera: new THREE.PerspectiveCamera(),
      away: new THREE.Vector4(0, 0, -1, 0),
      floor: -1,
      surfaces: [
        {
          mesh,
          topology: "tri",
          vertices: 3,
          copies,
          members: undefined,
          body: 1,
          offset: 0,
        },
      ],
      targets: state.targets[slot],
    };
  }

  test("reuses grow-only DataTexture and Float32Array readback buffer across frames and disposes them cleanly", (): void => {
    const state: IFlowState = createFlowState();
    const mesh: THREE.Mesh = new THREE.Mesh(
      new THREE.BufferGeometry(),
      new THREE.MeshBasicMaterial(),
    );
    const readLengths: number[] = [];
    const readBacking: ArrayBufferLike[] = [];
    const renderer: THREE.WebGLRenderer = mockRenderer((buffer: Float32Array): void => {
      readLengths.push(buffer.length);
      readBacking.push(buffer.buffer);
      buffer.fill(0);
      // Bottom row pixel 0 -> top-down row (height - 1), pixel 0.
      buffer[0] = 3.5;
      buffer[1] = -2.25;
      buffer[3] = 1;
    });

    try {
      const flow1: Float32Array = measureForwardFlow(
        state,
        renderer,
        makeFrame(state, 0, mesh, 2, 2, 1),
        makeFrame(state, 1, mesh, 2, 2, 1),
      );
      const firstTable: THREE.DataTexture | undefined = state.table;
      const firstRead: Float32Array | undefined = state.read;
      assert.ok(firstTable !== undefined);
      assert.ok(firstRead !== undefined);
      assert.equal(firstTable.image.height, 1);
      // Bottom-left pixel (y=0 in readback -> y=1 in top-down flow) has dx=3.5, dy=-2.25.
      assert.equal(flow1[4], 3.5);
      assert.equal(flow1[5], -2.25);
      assert.equal(flow1[0], FLOW_UNKNOWN);

      // Same size reuses exact same DataTexture and Float32Array without reallocating.
      measureForwardFlow(
        state,
        renderer,
        makeFrame(state, 0, mesh, 2, 2, 1),
        makeFrame(state, 1, mesh, 2, 2, 1),
      );
      assert.equal(state.table, firstTable);
      assert.equal(state.read, firstRead);
      assert.deepEqual(readLengths, [16, 16]);
      assert.equal(readBacking[1], readBacking[0]);

      // Shrinking raster uses exact-length subarray backed by the same buffer.
      measureForwardFlow(
        state,
        renderer,
        makeFrame(state, 0, mesh, 1, 1, 1),
        makeFrame(state, 1, mesh, 1, 1, 1),
      );
      assert.equal(state.read, firstRead);
      assert.equal(readLengths[2], 4);
      assert.equal(readBacking[2], readBacking[0]);

      // Growing rows past FLOW_TEXTURE_SIZE disposes the old table and grows once.
      let disposedOld: boolean = false;
      const origDispose: () => void = firstTable.dispose.bind(firstTable);
      firstTable.dispose = (): void => {
        disposedOld = true;
        origDispose();
      };
      measureForwardFlow(
        state,
        renderer,
        makeFrame(state, 0, mesh, 2, 2, FLOW_TEXTURE_SIZE + 1),
        makeFrame(state, 1, mesh, 2, 2, FLOW_TEXTURE_SIZE + 1),
      );
      assert.equal(disposedOld, true);
      assert.ok(state.table !== undefined && state.table !== firstTable);
      assert.equal(state.table.image.height, 2);

      // Subsequent smaller frame keeps the larger grow-only table without reallocating.
      const grownTable: THREE.DataTexture = state.table;
      measureForwardFlow(
        state,
        renderer,
        makeFrame(state, 0, mesh, 2, 2, 1),
        makeFrame(state, 1, mesh, 2, 2, 1),
      );
      assert.equal(state.table, grownTable);

      let disposedGrown: boolean = false;
      const origGrownDispose: () => void = grownTable.dispose.bind(grownTable);
      grownTable.dispose = (): void => {
        disposedGrown = true;
        origGrownDispose();
      };
      disposeFlowState(state);
      assert.equal(disposedGrown, true);
      assert.equal(state.table, undefined);
      assert.equal(state.tableData, undefined);
      assert.equal(state.read, undefined);
    } finally {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    }
  });
});
