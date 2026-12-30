import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { SharedStage } from "./SharedStage";

vi.mock("three", () => ({
  Vector2: class {},
  SRGBColorSpace: "srgb",
  WebGLRenderer: class {
    getSize() { return { x: 32, y: 32 }; }
    setPixelRatio() {}
    setViewport() {}
    setScissor() {}
    setScissorTest() {}
    render() {}
    forceContextLoss() {}
    dispose() {}
  },
}));

test("a canvas copy reports completion after drawImage and never reports a missing context", () => {
  let step: FrameRequestCallback;
  let clock = 11;
  const copies: number[] = [];
  const context = {
    clearRect() {},
    drawImage() { clock = 31; },
  };
  let available = false;
  const canvas = {
    clientWidth: 32, clientHeight: 32, width: 32, height: 32,
    getContext: () => available ? context : null,
  } as unknown as HTMLCanvasElement;
  class Watch {
    constructor(private readonly emit: (records: { target: Element; isIntersecting: boolean }[]) => void) {}
    observe(target: Element) { this.emit([{ target, isIntersecting: true }]); }
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal("IntersectionObserver", Watch);
  vi.stubGlobal("ResizeObserver", Watch);
  vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) => { step = fn; return 1; });
  vi.stubGlobal("cancelAnimationFrame", () => {});
  vi.stubGlobal("window", { devicePixelRatio: 1 });
  vi.stubGlobal("performance", { now: () => clock });
  let stop: (() => void) | undefined;
  try {
    stop = SharedStage.register({
      canvas,
      scene: {} as SharedStage.IView["scene"],
      camera: { updateProjectionMatrix() {} } as SharedStage.IView["camera"],
      tick: () => true,
      onDrawn: (copied) => { copies.push(copied); },
    });
    step!(5);
    assert.deepEqual(copies, []);
    available = true;
    step!(10);
    assert.deepEqual(copies, [31]);
  } finally {
    stop?.();
    vi.unstubAllGlobals();
  }
});
