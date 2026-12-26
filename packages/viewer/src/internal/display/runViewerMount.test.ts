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
