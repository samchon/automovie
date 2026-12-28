import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieViewerInspectorSceneHost } from "../../inspector/IAutoMovieViewerInspectorSceneHost";
import { createInspectorCanvasHost } from "./createInspectorCanvasHost";

test("draws every mount of a page on one canvas until the host is released", (): void => {
  /** Of each canvas made to draw on: how often its context was given back. */
  const made: { lost: number }[] = [];
  /** Without a context no renderer is made, so the test needs no graphics. */
  let context: object | null = null;
  const canvas: HTMLCanvasElement = {
    getContext: (): object => ({}),
    ownerDocument: {
      defaultView: {},
      createElement: (): object => {
        const drawn: { lost: number } = { lost: 0 };
        made.push(drawn);
        return {
          addEventListener: (): void => {},
          removeEventListener: (): void => {},
          getContext: (): object | null => context && {
            getExtension: (name: string): object | null =>
              name === "WEBGL_lose_context" ? { loseContext: (): void => void ++drawn.lost } : null,
          },
        };
      },
    },
  } as unknown as HTMLCanvasElement;
  const host: IAutoMovieViewerInspectorSceneHost = createInspectorCanvasHost(canvas);
  assert.equal(made.length, 0);
  for (let mount: number = 0; mount < 3; ++mount)
    assert.throws((): unknown => host.createRenderer(), /WebGL/u);
  assert.throws(() => host.createRenderer(true), /WebGL2/u);
  assert.deepEqual(made, [{ lost: 0 }]);

  context = {};
  host.dispose!();
  host.dispose!();
  assert.deepEqual(made, [{ lost: 1 }]);

  // A page that shows its inspector again draws on a new canvas.
  context = null;
  assert.throws((): unknown => host.createRenderer(), /WebGL/u);
  assert.deepEqual(made, [{ lost: 1 }, { lost: 0 }]);
});

test("caches canvas size and style between resize observer notifications", (): void => {
  let width: number = 640;
  let height: number = 360;
  let styleReads: number = 0;
  let resizeCallback: (() => void) | undefined;
  let disconnected: number = 0;
  class FakeResizeObserver {
    public constructor(callback: () => void) {
      resizeCallback = callback;
    }
    public observe(): void {}
    public disconnect(): void {
      ++disconnected;
    }
  }
  const view = {
    devicePixelRatio: 2,
    ResizeObserver: FakeResizeObserver,
    addEventListener: (): void => {},
    removeEventListener: (): void => {},
    getComputedStyle: (): { lineHeight: string } => {
      ++styleReads;
      return { lineHeight: "16px" };
    },
  };
  const canvas = {
    get clientWidth(): number {
      return width;
    },
    get clientHeight(): number {
      return height;
    },
    ownerDocument: { defaultView: view },
  } as unknown as HTMLCanvasElement;
  const host = createInspectorCanvasHost(canvas);
  const first = host.size();
  assert.deepEqual(first, { width: 640, height: 360, pixelRatio: 2, caption: 16 });
  for (let i: number = 0; i < 20; ++i) assert.equal(host.size(), first);
  assert.equal(styleReads, 1);

  // Positive control: ResizeObserver firing invalidates the cache and reads the new size.
  width = 800;
  height = 450;
  resizeCallback!();
  assert.deepEqual(host.size(), { width: 800, height: 450, pixelRatio: 2, caption: 16 });
  assert.equal(styleReads, 2);

  host.dispose!();
  assert.equal(disconnected, 1);
});
