import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";
import type { AutoMovieViewer } from "../../mount/AutoMovieViewer";
import type { IViewerMount } from "./IViewerMount";
import { runViewerMount } from "./runViewerMount";

describe("runViewerMount", (): void => {
  /** A canvas of a page that tells no one of a frame. */
  const canvas: HTMLCanvasElement = { getAttribute: (): null => null } as unknown as HTMLCanvasElement;

  /** A mount whose frames, size and drawings the test keeps. */
  interface IBench {
    readonly handle: Omit<AutoMovieViewer.IHandle, "renderer">;
    /** Each thing the mount did, in order. */
    readonly log: string[];
    /** Run the frame asked for at this wall millisecond. */
    frame(nowMs: number): void;
    /** Whether a frame is asked for. */
    waiting(): boolean;
    /** Lay the canvas out with this width, or hide it with 0. */
    lay(width: number): void;
  }

  function bench(
    options: AutoMovieViewer.IMountOptions = {},
    onFrame: AutoMovieViewer.FrameProducer = (): undefined => undefined,
    draws: () => boolean = (): boolean => true,
    page: { readonly canvas?: HTMLCanvasElement; readonly cancel?: () => void } = {},
  ): IBench {
    const shown: HTMLCanvasElement = page.canvas ?? canvas;
    const log: string[] = [];
    let width: number = 100;
    let size: AutoMovieViewerDisplay.IDrawingSize | null = null;
    let next: ((nowMs: number) => void) | null = null;
    const mount: IViewerMount = {
      canvas: shown,
      scene: new THREE.Scene(),
      camera: new THREE.PerspectiveCamera(),
      options: {
        ...options,
        onDrawn: (drawing: AutoMovieViewer.IDrawing): void => {
          assert.equal(drawing.canvas, shown);
          log.push(`drawn ${drawing.index} at ${drawing.seconds}`);
          options.onDrawn?.(drawing);
        },
      },
      onFrame: (seconds: number): AutoMovieViewer.FrameOutcome => {
        log.push(`frame ${seconds}`);
        return onFrame(seconds);
      },
      follow: (): ReturnType<IViewerMount["follow"]> => {
        const changed: boolean = width !== (size?.css.width ?? 0);
        if (changed)
          size =
            width === 0
              ? null
              : { css: { width, height: width }, pixelRatio: 1, device: { width, height: width }, wanted: null };
        return { size, changed: changed && size !== null };
      },
      render: (): boolean => {
        const drawn: boolean = draws();
        log.push(drawn ? "render" : "refused");
        return drawn;
      },
      release: (stopLoop: () => void): void => {
        stopLoop();
        log.push("release");
      },
      frames: {
        request: (frame: (nowMs: number) => void): number => {
          next = frame;
          return 1;
        },
        cancel: (): void => {
          next = null;
          page.cancel?.();
        },
      },
    };
    return {
      handle: runViewerMount(mount),
      log,
      frame: (nowMs: number): void => {
        const run: ((nowMs: number) => void) | null = next;
        next = null;
        assert.ok(run !== null);
        run(nowMs);
      },
      waiting: (): boolean => next !== null,
      lay: (wanted: number): void => {
        width = wanted;
      },
    };
  }

  for (const count of [8, 16])
    test(`a hidden mount coalesces ${count} invalidations and redraws once when visible`, () => {
      const shown = Object.assign(new EventTarget(), {
        getAttribute: (): null => null,
      }) as unknown as HTMLCanvasElement;
      let dirty = false;
      const { frame, lay, log, handle, waiting } = bench({
        shouldDraw: () => dirty,
        onDrawn: () => { dirty = false; },
      }, () => undefined, () => true, { canvas: shown });
      const draws = () => log.filter((line) => line === "render").length;
      try {
        lay(0);
        frame(0);
        assert.equal(draws(), 0);
        lay(100);
        frame(1);
        assert.equal(draws(), 1);
        lay(0);
        for (let i = 0; i < count; ++i) {
          dirty = true;
          shown.dispatchEvent(new Event("webglcontextrestored"));
          frame(2 + i);
        }
        assert.equal(draws(), 1);
        lay(100);
        frame(count + 2);
        frame(count + 3);
        assert.equal(draws(), 2);
        assert.equal(log.filter((line) => line.startsWith("frame ")).length, 2);
        dirty = true;
        frame(count + 4);
        frame(count + 5);
        assert.equal(draws(), 3);
      } finally {
        handle.stop();
      }
      assert.equal(waiting(), false);
    });

  test("keeps completed static pixels until an edit, redraw, resize or context restoration", (): void => {
    const totals: number[] = [];
    const times: number[] = [];
    for (const size of [8, 16]) {
      const observed = Object.assign(new EventTarget(), {
        getAttribute: (): string => "on",
      }) as unknown as HTMLCanvasElement;
      const completed: AutoMovieViewerDisplay.ICompletedFrame[] = [];
      observed.addEventListener("automovie:completed-frame", (event) => completed.push(event.detail));
      let dirty: boolean = false;
      let allowed: boolean = true;
      const { log, handle, frame, lay } = bench({
        shouldDraw: () => dirty,
        onDrawn: () => { dirty = false; },
      }, () => undefined, () => allowed, { canvas: observed });
      try {
        frame(0);
        for (let i = 1; i <= size; i++) frame(i * 1000);
        totals.push(completed.length);
        assert.equal(completed[0]!.elapsedSeconds, 0);
        const control = completed[0]!.control!;
        const release = control.freeze!();
        control.redraw!();
        assert.equal(completed.at(-1)!.changed, true);
        lay(200);
        frame(17000);
        times.push(completed.at(-1)!.elapsedSeconds!);
        lay(0);
        observed.dispatchEvent(new Event("webglcontextrestored"));
        frame(18000);
        lay(200);
        frame(19000);
        observed.dispatchEvent(new Event("webglcontextrestored"));
        frame(20000);
        release();
        frame(21000);
        dirty = true;
        allowed = false;
        frame(22000);
        dirty = false;
        allowed = true;
        frame(23000);
        assert.equal(log.filter((line) => line === "refused").length, 1);
        times.push(completed.at(-1)!.elapsedSeconds!);
        totals.push(completed.length);
      } finally {
        handle.stop();
      }
    }
    assert.deepEqual(totals, [1, 6, 1, 6]);
    assert.deepEqual(times, [0, 2, 0, 2]);
  });

  test("keeps time through idle draws and releases the restore listener after an invalidation error", (): void => {
    const canvas = new EventTarget();
    let removed = 0;
    const remove = canvas.removeEventListener.bind(canvas);
    canvas.removeEventListener = (name, listener, options) => {
      if (name === "webglcontextrestored") removed++;
      remove(name, listener, options);
    };
    let requests = 0;
    const failure = new Error("changed input");
    const errors: unknown[] = [];
    const { frame, log, waiting } = bench({
      shouldDraw: () => {
        requests++;
        if (requests === 3) throw failure;
        return requests === 2;
      },
      onError: (error) => { errors.push(error); },
    }, undefined, undefined, { canvas: canvas as HTMLCanvasElement });
    frame(0);
    frame(500);
    frame(1500);
    frame(2000);
    assert.deepEqual(log, [
      "frame 0", "render", "drawn 0 at 0",
      "frame 1.5", "render", "drawn 1 at 1.5", "release",
    ]);
    assert.deepEqual(errors, [failure]);
    assert.equal(removed, 1);
    assert.equal(waiting(), false);
  });

  test("asks for the seconds since the first frame, draws them and tells each drawing", (): void => {
    const { log, frame }: IBench = bench();
    frame(5000);
    frame(5500);
    assert.deepEqual(log, [
      "frame 0",
      "render",
      "drawn 0 at 0",
      "frame 0.5",
      "render",
      "drawn 1 at 0.5",
    ]);
  });

  test("leaves the picture to a producer that says it drew", (): void => {
    const { log, frame }: IBench = bench({}, (): boolean => true);
    frame(0);
    assert.deepEqual(log, ["frame 0", "drawn 0 at 0"]);
  });

  test("goes on without a picture while the camera can draw none, also over a new size", (): void => {
    let drawable: boolean = false;
    const { log, frame, lay }: IBench = bench(
      {},
      (): undefined => undefined,
      (): boolean => drawable,
    );
    frame(0);
    drawable = true;
    frame(500);
    drawable = false;
    frame(1000);
    lay(50);
    frame(1500);
    assert.deepEqual(
      log.filter((line: string): boolean => !line.startsWith("frame")),
      ["refused", "render", "drawn 0 at 0.5", "refused", "refused", "refused"],
    );
  });

  test("plays the interval, speed and repeat it is given", (): void => {
    const once: IBench = bench({ clock: { interval: [2, 10], rate: 4 } });
    for (const ms of [0, 1000, 99_000]) once.frame(ms);
    assert.deepEqual(once.log.filter((line: string): boolean => line.startsWith("frame")), ["frame 2", "frame 6", "frame 10"]);
    const loop: IBench = bench({ clock: { interval: [1, 3], mode: "loop" } });
    for (const ms of [0, 5000]) loop.frame(ms);
    assert.deepEqual(loop.log.filter((line: string): boolean => line.startsWith("frame")), ["frame 1", "frame 2"]);
    assert.throws((): IBench => bench({ clock: { rate: 0 } }));
  });

  test("draws the shown second again on a canvas that changed its size, and nothing on a hidden one", (): void => {
    const { log, frame, lay }: IBench = bench();
    frame(0);
    frame(1000);
    log.length = 0;
    lay(200);
    frame(2000);
    assert.deepEqual(log, ["frame 1", "render", "drawn 2 at 1", "frame 2", "render", "drawn 3 at 2"]);
    log.length = 0;
    lay(0);
    frame(3000);
    assert.deepEqual(log, []);
    lay(200);
    frame(4000);
    assert.equal(log.at(-1), "drawn 5 at 4");
  });

  test("asks a producer that draws itself again after a change of size", (): void => {
    const { log, frame, lay }: IBench = bench({}, (): boolean => true);
    frame(0);
    lay(200);
    frame(1000);
    assert.deepEqual(log, ["frame 0", "drawn 0 at 0", "frame 0", "drawn 1 at 0", "frame 1", "drawn 2 at 1"]);
  });

  test("stops and releases once when the producer throws", (): void => {
    const refusal: Error = new Error("no pose");
    const { handle, log, frame, waiting }: IBench = bench({}, (): never => {
      throw refusal;
    });
    assert.throws((): void => frame(0), (error: unknown): boolean => error === refusal);
    assert.equal(waiting(), false);
    handle.stop();
    assert.deepEqual(log, ["frame 0", "release"]);
    assert.throws((): void => handle.completeFrame(1), /closed/);
  });

  test("an error of the listener is an error of the loop", (): void => {
    const { log, frame }: IBench = bench({
      onDrawn: (): never => {
        throw new Error("disk full");
      },
    });
    assert.throws((): void => frame(0), /disk full/);
    assert.equal(log.at(-1), "release");
  });

  test("delivers frame-loop errors to onError after stopping and releasing", (): void => {
    const refusal: Error = new Error("frame failed");
    const reported: unknown[] = [];
    const { handle, log, frame, waiting }: IBench = bench(
      {
        onError: (error: unknown): void => {
          reported.push(error);
        },
      },
      (): never => {
        throw refusal;
      },
    );
    frame(0);
    assert.deepEqual(reported, [refusal]);
    assert.equal(waiting(), false);
    assert.deepEqual(log, ["frame 0", "release"]);
    assert.throws((): void => handle.completeFrame(1), /closed/);
  });

  test("tells a host's own drawing", (): void => {
    const { handle, log, frame }: IBench = bench();
    frame(0);
    log.length = 0;
    handle.completeFrame(7);
    handle.completeFrame();
    assert.deepEqual(log, ["drawn 1 at 7", "drawn 2 at 7"]);
  });

  test("lets a held producer go although the page cannot cancel the pending frame", (): void => {
    const refusal: Error = new Error("no such frame");
    const resumed: boolean[] = [];
    let control: AutoMovieViewerDisplay.ICompletedFrame["control"];
    const observed: HTMLCanvasElement = {
      getAttribute: (): string => "on",
      dispatchEvent: (event: CustomEvent<AutoMovieViewerDisplay.ICompletedFrame>): boolean => {
        ({ control } = event.detail);
        return true;
      },
    } as unknown as HTMLCanvasElement;
    const { handle, frame }: IBench = bench(
      { freezeCompleted: () => (resume: boolean): void => void resumed.push(resume) },
      (): undefined => undefined,
      (): boolean => true,
      { canvas: observed, cancel: (): never => { throw refusal; } },
    );
    frame(0);
    control!.freeze!();
    assert.throws((): void => handle.stop(), (error: unknown): boolean => error === refusal);
    assert.deepEqual(resumed, [false]);
  });

  test("is stopped by its owner without a further frame", (): void => {
    const { handle, log, waiting }: IBench = bench();
    assert.equal(waiting(), true);
    handle.stop();
    handle.stop();
    assert.equal(waiting(), false);
    assert.deepEqual(log, ["release"]);
  });
});
