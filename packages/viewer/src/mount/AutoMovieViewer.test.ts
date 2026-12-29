import assert from "node:assert/strict";
import { afterEach, describe, test, vi } from "vitest";
import * as THREE from "three";

import {
  AutoMovieViewer,
  type AutoMovieViewerDisplay,
} from "../index";

describe("AutoMovieViewer.release", (): void => {
  function createRecordingRenderer(): {
    renderer: THREE.WebGLRenderer;
    events: string[];
  } {
    const events: string[] = [];
    const renderer = {
      shadowMap: { enabled: true },
      getRenderTarget: (): null => null,
      renderLists: {
        dispose: (): void => {
          events.push("renderLists.dispose");
        },
      },
      dispose: (): void => {
        events.push("renderer.dispose");
      },
      forceContextLoss: (): void => {
        events.push("renderer.forceContextLoss");
      },
    } as unknown as THREE.WebGLRenderer;
    return { renderer, events };
  }

  test("stops the loop, resets scene shadow targets, and releases the renderer in order", (): void => {
    const { renderer, events } = createRecordingRenderer();
    const scene = new THREE.Scene();
    const light = new THREE.DirectionalLight();
    const target = {
      depthTexture: null,
      dispose: (): void => {
        events.push("shadow.dispose");
      },
    } as unknown as THREE.WebGLRenderTarget;
    light.shadow.map = target;
    scene.add(light);

    AutoMovieViewer.release(renderer, scene, (): void => {
      events.push("stopLoop");
    });

    assert.deepEqual(events, ["stopLoop", "shadow.dispose", "renderer.dispose"]);
    assert.equal(light.shadow.map, null);
  });

  test("runs every remaining cleanup step even when an earlier step throws", (): void => {
    const { renderer, events } = createRecordingRenderer();
    const scene = new THREE.Scene();
    const light = new THREE.DirectionalLight();
    light.shadow.map = {
      depthTexture: null,
      dispose: (): void => {
        events.push("shadow.dispose");
      },
    } as unknown as THREE.WebGLRenderTarget;
    scene.add(light);

    const stopError = new Error("stop failed");
    assert.throws(
      (): void => {
        AutoMovieViewer.release(renderer, scene, (): void => {
          events.push("stopLoop");
          throw stopError;
        });
      },
      (error: unknown): boolean => error === stopError,
    );

    assert.deepEqual(events, ["stopLoop", "shadow.dispose", "renderer.dispose"]);
  });
});

describe("AutoMovieViewer.mount", (): void => {
  afterEach((): void => {
    vi.unstubAllGlobals();
  });

  /** Minimal WebGL2 context double so real THREE.WebGLRenderer constructs and renders cleanly in Node. */
  function createCanvas(initialWidth: number = 160, initialHeight: number = 120): {
    readonly canvas: HTMLCanvasElement;
    setSize: (width: number, height: number) => void;
    readonly clears: () => number;
  } {
    let clientWidth: number = initialWidth;
    let clientHeight: number = initialHeight;
    let clearCount: number = 0;
    const target = new EventTarget();
    const constants: Record<string, number> = {
      NO_ERROR: 0,
      VERSION: 0x1f02,
      SHADING_LANGUAGE_VERSION: 0x8b8c,
      MAX_TEXTURE_SIZE: 0x0d33,
      MAX_CUBE_MAP_TEXTURE_SIZE: 0x851c,
      MAX_RENDERBUFFER_SIZE: 0x84e8,
      MAX_TEXTURE_IMAGE_UNITS: 0x8872,
      MAX_VERTEX_TEXTURE_IMAGE_UNITS: 0x8b4c,
      MAX_COMBINED_TEXTURE_IMAGE_UNITS: 0x8b4d,
      MAX_VERTEX_ATTRIBS: 0x8869,
      MAX_VERTEX_UNIFORM_VECTORS: 0x8dfb,
      MAX_FRAGMENT_UNIFORM_VECTORS: 0x8dfd,
      MAX_VARYING_VECTORS: 0x8dfc,
      MAX_SAMPLES: 0x8d57,
      MAX_VIEWPORT_DIMS: 0x0d3a,
      SCISSOR_BOX: 0x0c10,
      VIEWPORT: 0x0ba2,
      FRAMEBUFFER_COMPLETE: 0x8cd5,
      TEXTURE_2D: 0x0de1,
      RGBA: 0x1908,
      UNSIGNED_BYTE: 0x1401,
      FLOAT: 0x1406,
      HIGH_FLOAT: 0x8df2,
      MEDIUM_FLOAT: 0x8df1,
      LOW_FLOAT: 0x8df0,
    };
    const gl = new Proxy(
      {
        ...constants,
        get drawingBufferWidth(): number {
          return canvas.width;
        },
        get drawingBufferHeight(): number {
          return canvas.height;
        },
        getContextAttributes: () => ({ alpha: true, antialias: true, depth: true, stencil: true, powerPreference: "default" }),
        getParameter: (param: number): unknown => {
          if (param === constants.VERSION) return "WebGL 2.0";
          if (param === constants.SHADING_LANGUAGE_VERSION) return "WebGL GLSL ES 3.00";
          if (param === constants.MAX_TEXTURE_SIZE || param === constants.MAX_CUBE_MAP_TEXTURE_SIZE || param === constants.MAX_RENDERBUFFER_SIZE) return 4096;
          if (param === constants.MAX_TEXTURE_IMAGE_UNITS || param === constants.MAX_VERTEX_TEXTURE_IMAGE_UNITS || param === constants.MAX_COMBINED_TEXTURE_IMAGE_UNITS || param === constants.MAX_VERTEX_ATTRIBS) return 16;
          if (param === constants.MAX_VERTEX_UNIFORM_VECTORS || param === constants.MAX_FRAGMENT_UNIFORM_VECTORS || param === constants.MAX_VARYING_VECTORS) return 256;
          if (param === constants.MAX_SAMPLES) return 4;
          if (param === constants.MAX_VIEWPORT_DIMS) return new Int32Array([4096, 4096]);
          if (param === constants.SCISSOR_BOX || param === constants.VIEWPORT) return new Int32Array([0, 0, clientWidth, clientHeight]);
          return 0;
        },
        getExtension: (): null => null,
        getShaderPrecisionFormat: () => ({ rangeMin: 127, rangeMax: 127, precision: 23 }),
        createTexture: () => ({}),
        createFramebuffer: () => ({}),
        createRenderbuffer: () => ({}),
        createBuffer: () => ({}),
        createProgram: () => ({}),
        createShader: () => ({}),
        createVertexArray: () => ({}),
        getProgramParameter: () => true,
        getShaderParameter: () => true,
        getUniformLocation: () => ({}),
        getAttribLocation: () => 0,
        getActiveUniform: () => null,
        getActiveAttrib: () => null,
        getError: () => constants.NO_ERROR,
        checkFramebufferStatus: () => constants.FRAMEBUFFER_COMPLETE,
        clear: (): void => {
          ++clearCount;
        },
      },
      {
        get(obj, prop) {
          if (prop in obj) return obj[prop as keyof typeof obj];
          if (typeof prop === "string" && /^[A-Z0-9_]+$/u.test(prop)) return 0;
          return (): number => 0;
        },
      },
    );
    const canvas = Object.assign(target, {
      width: initialWidth,
      height: initialHeight,
      style: { width: "", height: "" },
      getAttribute: (): string => "on",
      getContext: (kind: string): unknown =>
        kind === "webgl2" || kind === "webgl" ? gl : null,
    }) as unknown as HTMLCanvasElement;
    Object.defineProperties(canvas, {
      clientWidth: {
        get: (): number => clientWidth,
        enumerable: true,
        configurable: true,
      },
      clientHeight: {
        get: (): number => clientHeight,
        enumerable: true,
        configurable: true,
      },
    });
    return {
      canvas,
      setSize: (width: number, height: number): void => {
        clientWidth = width;
        clientHeight = height;
      },
      clears: (): number => clearCount,
    };
  }

  test("preserves completed static pixels through public AutoMovieViewer.mount until edit, redraw, resize or context restoration", (): void => {
    let nextFrame: FrameRequestCallback | null = null;
    vi.stubGlobal("window", { devicePixelRatio: 1 });
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback): number => {
      nextFrame = cb;
      return 1;
    });
    vi.stubGlobal("cancelAnimationFrame", (): void => {
      nextFrame = null;
    });

    const totals: number[] = [];
    for (const idleFrames of [8, 16]) {
      const { canvas, setSize } = createCanvas(160, 120);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(60, 4 / 3, 0.1, 100);
      const completed: AutoMovieViewerDisplay.ICompletedFrame[] = [];
      canvas.addEventListener("automovie:completed-frame", (event): void => {
        completed.push((event as CustomEvent<AutoMovieViewerDisplay.ICompletedFrame>).detail);
      });

      let dirty: boolean = false;
      let producerCalls: number = 0;
      const drawn: AutoMovieViewer.IDrawing[] = [];
      const handle: AutoMovieViewer.IHandle = AutoMovieViewer.mount(
        canvas,
        scene,
        camera,
        (): undefined => {
          ++producerCalls;
          return undefined;
        },
        {
          pixelRatio: 1,
          shouldDraw: (): boolean => dirty,
          onDrawn: (info: AutoMovieViewer.IDrawing): void => {
            dirty = false;
            drawn.push(info);
          },
        },
      );
      const step = (ms: number): void => {
        const fn: FrameRequestCallback | null = nextFrame;
        nextFrame = null;
        assert.ok(fn !== null);
        fn(ms);
      };
      try {
        // First frame draws once; N idle frames keep static pixels with zero extra producer calls.
        step(0);
        for (let i: number = 1; i <= idleFrames; ++i) step(i * 1000);
        assert.equal(producerCalls, 1);
        assert.equal(drawn.length, 1);
        totals.push(completed.length);

        // Explicit redraw, resize, context restoration and dirty edit each trigger one draw.
        const control = completed[0]!.control!;
        control.redraw!();
        assert.equal(drawn.length, 2);

        setSize(320, 240);
        step(17_000);
        assert.equal(drawn.length, 3);

        canvas.dispatchEvent(new Event("webglcontextrestored"));
        step(18_000);
        assert.equal(drawn.length, 4);

        dirty = true;
        step(19_000);
        assert.equal(drawn.length, 5);
        assert.equal(dirty, false);
      } finally {
        handle.stop();
      }
      assert.equal(nextFrame, null);
    }
    assert.deepEqual(totals, [1, 1]);
  });
});
