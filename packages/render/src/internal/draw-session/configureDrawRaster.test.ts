import { Vector2, Vector4, WebGLRenderTarget } from "three";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { configureDrawRaster } from "./configureDrawRaster";

describe("Draw raster configuration", (): void => {
  it("writes dimensions only when an extent changes and reapplies the full viewport", (): void => {
    const { renderer, state, configure } = fixture();
    configure(960, 540);
    renderer.setViewport(40, 20, 100, 60);
    state.scissor.set(10, 11, 40, 41);
    configure(960, 540, 0);
    configure(960, 540);

    assert.deepEqual(state.writes, [
      ["width", 960],
      ["height", 540],
    ]);
    assert.deepEqual(state.viewport.toArray(), [0, 0, 960, 540]);
    assert.deepEqual(state.scissor.toArray(), [10, 11, 40, 41]);
    assert.deepEqual(state.clearAlpha, [1, 0, 1]);
    assert.equal(state.viewportWrites, 4);

    configure(480, 270);
    configure(500, 280);
    configure(500, 280);
    assert.deepEqual(state.writes.slice(2), [
      ["width", 480],
      ["height", 270],
      ["width", 500],
      ["height", 280],
    ]);
    assert.deepEqual(state.viewport.toArray(), [0, 0, 500, 280]);
  });

  it("keeps native resizing when the actual raster or clear state disagrees", (): void => {
    const mismatches: ReadonlyArray<
      readonly [string, (draw: IRasterFixture) => void]
    > = [
      ["logical size", ({ state }): void => { state.logical.x = 319; }],
      ["canvas size", ({ state }): void => { state.width = 319; }],
      ["native buffer", ({ state }): void => { state.native.drawingBufferHeight = 239; }],
      ["pixel ratio", ({ state }): void => { state.ratio = 2; }],
      ["scissor", ({ state }): void => { state.scissorTest = true; }],
      ["full clear", ({ renderer }): void => { renderer.autoClear = false; }],
      ["color clear", ({ renderer }): void => { renderer.autoClearColor = false; }],
      ["depth clear", ({ renderer }): void => { renderer.autoClearDepth = false; }],
      ["stencil clear", ({ renderer }): void => { renderer.autoClearStencil = false; }],
      ["target", ({ state }): void => { state.target = new WebGLRenderTarget(320, 240); }],
    ];
    for (const [name, dirty] of mismatches) {
      const draw: IRasterFixture = fixture();
      dirty(draw);
      draw.configure(320, 240);
      const scale: number = draw.state.ratio;
      assert.deepEqual(draw.state.writes, [
        ["width", 320 * scale],
        ["height", 240 * scale],
      ], name);
      assert.deepEqual(draw.state.viewport.toArray(), [0, 0, 320, 240], name);
      draw.state.target?.dispose();
    }

    const observed: IRasterFixture = fixture();
    observed.configure(320, 240, 0, true);
    assert.deepEqual(observed.state.writes, [
      ["width", 320],
      ["height", 240],
    ]);
    observed.renderer.xr.isPresenting = true;
    observed.configure(320, 240);
    assert.equal(observed.state.writes.length, 2);
    assert.equal(observed.state.viewportWrites, 1);
  });

  it("retries a resize interrupted between canvas assignments", (): void => {
    const { state, configure } = fixture();
    state.failResize = true;
    assert.throws(() => configure(960, 540), /interrupted resize/u);
    assert.deepEqual(state.writes, [["width", 960]]);
    assert.equal(state.height, 240);
    state.failResize = false;
    configure(960, 540);
    configure(960, 540);
    assert.deepEqual(state.writes, [
      ["width", 960],
      ["width", 960],
      ["height", 540],
    ]);
    assert.deepEqual(state.viewport.toArray(), [0, 0, 960, 540]);
  });
});

function fixture(): IRasterFixture {
  const state: IRasterFixtureState = {
    writes: [],
    viewportWrites: 0,
    clearAlpha: [],
    width: 320,
    height: 240,
    ratio: 1,
    target: null,
    scissorTest: false,
    logical: new Vector2(320, 240),
    viewport: new Vector4(0, 0, 320, 240),
    scissor: new Vector4(0, 0, 320, 240),
    native: { drawingBufferWidth: 320, drawingBufferHeight: 240 },
    failResize: false,
  };
  const xr: { isPresenting: boolean } = { isPresenting: false };
  const clears: Pick<
    Parameters<typeof configureDrawRaster>[0],
    "autoClear" | "autoClearColor" | "autoClearDepth" | "autoClearStencil"
  > = {
    autoClear: true,
    autoClearColor: true,
    autoClearDepth: true,
    autoClearStencil: true,
  };
  const renderer = {
    ...clears,
    xr,
    domElement: {
      get width(): number {
        return state.width;
      },
      set width(value: number) {
        state.writes.push(["width", value]);
        state.width = state.native.drawingBufferWidth = value;
      },
      get height(): number {
        return state.height;
      },
      set height(value: number) {
        state.writes.push(["height", value]);
        state.height = state.native.drawingBufferHeight = value;
      },
    },
    getContext: (): IRasterFixtureState["native"] => state.native,
    getPixelRatio: (): number => state.ratio,
    getRenderTarget: (): WebGLRenderTarget | null => state.target,
    getScissorTest: (): boolean => state.scissorTest,
    getSize: (into: Vector2): Vector2 => into.copy(state.logical),
    setClearAlpha: (alpha: number): void => {
      state.clearAlpha.push(alpha);
    },
    setSize(width: number, height: number, updateStyle?: boolean): void {
      assert.equal(updateStyle, false);
      if (this.xr.isPresenting) return;
      state.logical.set(width, height);
      this.domElement.width = width * state.ratio;
      if (state.failResize) throw new Error("interrupted resize");
      this.domElement.height = height * state.ratio;
      this.setViewport(0, 0, width, height);
    },
    setViewport(
      x: number | Vector4,
      y?: number,
      width?: number,
      height?: number,
    ): void {
      state.viewportWrites++;
      if (x instanceof Vector4) state.viewport.copy(x);
      else if (y === undefined || width === undefined || height === undefined)
        throw new Error("setViewport received a partial rectangle");
      else state.viewport.set(x, y, width, height);
    },
  } satisfies Parameters<typeof configureDrawRaster>[0];
  const size: Vector2 = new Vector2();
  return {
    state,
    renderer,
    configure: (
      width: number,
      height: number,
      alpha: 0 | 1 = 1,
      resetCanvas: boolean = false,
    ): void =>
      configureDrawRaster(renderer, width, height, size, alpha, resetCanvas),
  };
}

interface IRasterFixture {
  state: IRasterFixtureState;
  renderer: IRasterFixtureRenderer;
  configure(
    width: number,
    height: number,
    alpha?: 0 | 1,
    resetCanvas?: boolean,
  ): void;
}

interface IRasterFixtureRenderer extends Pick<
  Parameters<typeof configureDrawRaster>[0],
  | "autoClear"
  | "autoClearColor"
  | "autoClearDepth"
  | "autoClearStencil"
  | "getPixelRatio"
  | "getRenderTarget"
  | "getScissorTest"
  | "getSize"
  | "setClearAlpha"
  | "setSize"
  | "setViewport"
  | "getContext"
> {
  domElement: { width: number; height: number };
  xr: { isPresenting: boolean };
}

interface IRasterFixtureState {
  writes: Array<["width" | "height", number]>;
  viewportWrites: number;
  clearAlpha: number[];
  width: number;
  height: number;
  ratio: number;
  target: WebGLRenderTarget | null;
  scissorTest: boolean;
  logical: Vector2;
  viewport: Vector4;
  scissor: Vector4;
  native: { drawingBufferWidth: number; drawingBufferHeight: number };
  failResize: boolean;
}
