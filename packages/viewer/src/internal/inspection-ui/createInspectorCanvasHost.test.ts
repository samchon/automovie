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

test("finishes all cleanup steps and preserves errors when ResizeObserver.disconnect throws", (): void => {
  const observerError: Error = new Error("observer disconnect failed");
  let observerDisconnects: number = 0;
  let resizeAdds: number = 0;
  let resizeRemoves: number = 0;
  let allocationsListenerRemoves: number = 0;
  let lostContextCalls: number = 0;
  let contextCalls: number = 0;
  let width: number = 640;
  let height: number = 360;
  let resizeListener: (() => void) | undefined;
  let allocationsClearListener: (() => void) | undefined;

  class ThrowingResizeObserver {
    public observe(): void {}
    public disconnect(): void {
      ++observerDisconnects;
      throw observerError;
    }
  }

  let nextCode: number = 1000;
  const glBacking: Record<string, unknown> = {
    getExtension: (name: string): object | null =>
      name === "WEBGL_lose_context"
        ? {
            loseContext: (): void => {
              ++lostContextCalls;
            },
          }
        : null,
  };
  const glDouble: object = new Proxy(glBacking, {
    get(target, key): unknown {
      if (key in target) return target[key as string];
      if (typeof key === "string") {
        if (key === key.toUpperCase()) {
          const code: number = nextCode++;
          target[key] = code;
          return code;
        }
        const stub = (): void => {};
        target[key] = stub;
        return stub;
      }
      return undefined;
    },
  });

  const view = {
    devicePixelRatio: 2,
    ResizeObserver: ThrowingResizeObserver,
    addEventListener: (event: string, listener: () => void): void => {
      if (event === "resize") {
        ++resizeAdds;
        resizeListener = listener;
      }
    },
    removeEventListener: (event: string, listener: () => void): void => {
      if (event === "resize") {
        assert.equal(listener, resizeListener);
        ++resizeRemoves;
      }
    },
    getComputedStyle: (): { lineHeight: string } => ({ lineHeight: "16px" }),
  };

  const canvas = {
    get clientWidth(): number {
      return width;
    },
    get clientHeight(): number {
      return height;
    },
    getContext: (): object => ({}),
    ownerDocument: {
      defaultView: view,
      createElement: (): object => ({
        addEventListener: (event: string, listener: () => void): void => {
          if (event === "webglcontextlost" && allocationsClearListener === undefined)
            allocationsClearListener = listener;
        },
        removeEventListener: (event: string, listener: () => void): void => {
          if (event === "webglcontextlost" && listener === allocationsClearListener)
            ++allocationsListenerRemoves;
        },
        // Calls 1-2 supply glDouble to recordAllocations and ownOpeningTextures;
        // calls 3-4 return null so Three.WebGLRenderer throws before GPU init;
        // call 5+ supplies glDouble to dispose()'s WEBGL_lose_context lookup.
        getContext: (): object | null => {
          ++contextCalls;
          return contextCalls === 3 || contextCalls === 4 ? null : glDouble;
        },
      }),
    },
  } as unknown as HTMLCanvasElement;

  const host: IAutoMovieViewerInspectorSceneHost = createInspectorCanvasHost(canvas);
  assert.deepEqual(host.size(), { width: 640, height: 360, pixelRatio: 2, caption: 16 });
  assert.throws(
    (): unknown => host.createRenderer(true),
    /Error creating WebGL context/u,
  );
  assert.equal(resizeAdds, 1);
  assert.ok(allocationsClearListener !== undefined);

  assert.throws(
    (): void => host.dispose!(),
    (error: unknown): boolean => error === observerError,
  );
  assert.deepEqual(
    [observerDisconnects, resizeRemoves, allocationsListenerRemoves, lostContextCalls],
    [1, 1, 1, 1],
  );

  // Cached size was cleared and a second dispose is a clean no-op.
  width = 800;
  height = 450;
  assert.deepEqual(host.size(), { width: 800, height: 450, pixelRatio: 2, caption: 16 });
  host.dispose!();
  assert.deepEqual(
    [observerDisconnects, resizeRemoves, allocationsListenerRemoves, lostContextCalls],
    [1, 1, 1, 1],
  );
});

test("aggregates multiple cleanup failures while still releasing WebGL context", (): void => {
  const observerError: Error = new Error("observer failure");
  const resizeError: Error = new Error("resize listener failure");
  let lostContextCalls: number = 0;
  let context: object | null = null;

  class ThrowingResizeObserver {
    public observe(): void {}
    public disconnect(): void {
      throw observerError;
    }
  }

  const canvas = {
    clientWidth: 320,
    clientHeight: 180,
    getContext: (): object => ({}),
    ownerDocument: {
      defaultView: {
        devicePixelRatio: 1,
        ResizeObserver: ThrowingResizeObserver,
        addEventListener: (): void => {},
        removeEventListener: (): void => {
          throw resizeError;
        },
        getComputedStyle: (): { lineHeight: string } => ({ lineHeight: "0px" }),
      },
      createElement: (): object => ({
        addEventListener: (): void => {},
        removeEventListener: (): void => {},
        getContext: (): object | null =>
          context && {
            getExtension: (name: string): object | null =>
              name === "WEBGL_lose_context"
                ? {
                    loseContext: (): void => {
                      ++lostContextCalls;
                    },
                  }
                : null,
          },
      }),
    },
  } as unknown as HTMLCanvasElement;

  const host: IAutoMovieViewerInspectorSceneHost = createInspectorCanvasHost(canvas);
  assert.throws((): unknown => host.createRenderer(), /WebGL/u);
  context = {};
  assert.throws(
    (): void => host.dispose!(),
    (error: unknown): boolean =>
      error instanceof AggregateError &&
      error.errors.length === 2 &&
      error.errors[0] === observerError &&
      error.errors[1] === resizeError,
  );
  assert.equal(lostContextCalls, 1);
  host.dispose!();
  assert.equal(lostContextCalls, 1);
});
