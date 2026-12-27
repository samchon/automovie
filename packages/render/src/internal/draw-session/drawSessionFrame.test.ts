import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieDrawCall,
  IAutoMovieDrawResult,
  IAutoMovieDrawnPass,
  IAutoMovieDrawnSurfacePoint,
} from "@automovie/interface";

import { closeDrawSession } from "./closeDrawSession";
import { drawSessionFrame } from "./drawSessionFrame";
import type { IDrawSession } from "./IDrawSession";

describe("drawSessionFrame", (): void => {
  test("reports the first refused pass before draining the last one at close", async () => {
    let release!: () => void;
    const gate: Promise<void> = new Promise((resolve) => {
      release = resolve;
    });
    const events: string[] = [];
    const base = session();
    const current: IDrawSession = {
      ...base,
      page: {
        ...base.page,
        evaluate: async (): Promise<never> => {
          events.push("ask");
          if (events.length === 1) throw new Error("First refusal");
          await gate;
          events.push("last");
          throw new Error("Second refusal");
        },
        close: async (): Promise<void> => {
          events.push("close");
        },
      },
    };
    await assert.rejects(drawSessionFrame(current, 0, ["beauty", "depth"]), /First refusal/);
    const closing = closeDrawSession(current);
    await Promise.resolve();
    assert.deepEqual(events, ["ask", "ask"]);
    release();
    await closing;
    assert.deepEqual(events, ["ask", "ask", "last", "close"]);
  });

  test("draws each pass of one second as a plain film request at the subject's size", async (): Promise<void> => {
    const calls: IAutoMovieDrawCall[] = [];
    const passes: IAutoMovieDrawnPass[] = await withDraw(
      async (call: IAutoMovieDrawCall): Promise<IAutoMovieDrawResult> => {
        calls.push(call);
        return result(call.request.shade === "beauty");
      },
      (): Promise<IAutoMovieDrawnPass[]> =>
        drawSessionFrame(session(), 1.5, ["beauty", "depth"], "delivery", "transparent", "beauty"),
    );
    assert.deepEqual(
      calls.map((call: IAutoMovieDrawCall): [string, string, number, number, readonly number[], number] => [
        call.request.shade,
        call.view,
        call.width,
        call.height,
        call.frame,
        call.seconds,
      ]),
      [
        ["beauty", "film", 1, 1, [1.5], 1.5],
        ["depth", "film", 1, 1, [1.5], 1.5],
      ],
    );
    assert.deepEqual(
      calls.map((call: IAutoMovieDrawCall): [unknown, unknown, unknown] => [
        call.inspectionDiagnostics,
        call.omitInspectionDiagnostics,
        call.background,
      ]),
      [
        ["delivery", undefined, "transparent"],
        ["delivery", true, "transparent"],
      ],
    );
    assert.deepEqual(
      passes.map((pass: IAutoMovieDrawnPass): [string, number[], boolean] => [
        pass.pass,
        [...pass.picture.pixels],
        pass.voices !== undefined,
      ]),
      [
        ["beauty", [9, 8, 7, 255], true],
        ["depth", [9, 8, 7, 255], false],
      ],
    );
  });

  test("asks the first pass alone for picks and tracked points", async (): Promise<void> => {
    const calls: IAutoMovieDrawCall[] = [];
    const point = { u: 0.5, v: 0.25 };
    const surface: IAutoMovieDrawnSurfacePoint = {
      path: "ball", topology: "sha256:ball", corner: 0, barycentric: [1, 0, 0],
    };
    const passes: IAutoMovieDrawnPass[] = await withDraw(
      async (call: IAutoMovieDrawCall): Promise<IAutoMovieDrawResult> => {
        calls.push(call);
        return {
          ...result(false),
          ...(call.request.pick.length === 0 ? {} : { picks: [{ point, hits: [], skipped: [] }] }),
          ...(call.track === undefined ? {} : { tracked: [{ state: "ended" }] }),
        };
      },
      (): Promise<IAutoMovieDrawnPass[]> =>
        drawSessionFrame(session(), 0, ["beauty", "depth"], "delivery", undefined, "beauty", {
          settings: { depth: "relative" }, pick: [point], track: [surface],
        }),
    );
    assert.deepEqual(
      calls.map((call: IAutoMovieDrawCall) => [call.request.pick, call.track, call.request.settings.depth]),
      [[[point], [surface], "relative"], [[], undefined, "relative"]],
    );
    assert.deepEqual(
      passes.map((pass: IAutoMovieDrawnPass) => [pass.picks?.length, pass.tracked]),
      [[1, [{ state: "ended" }]], [undefined, undefined]],
    );
  });

  test("leaves the optional call members out when none is asked", async (): Promise<void> => {
    const calls: IAutoMovieDrawCall[] = [];
    await withDraw(
      async (call: IAutoMovieDrawCall): Promise<IAutoMovieDrawResult> => {
        calls.push(call);
        return result(false);
      },
      (): Promise<IAutoMovieDrawnPass[]> => drawSessionFrame(session(), 0, ["mask"]),
    );
    assert.deepEqual(
      ["inspectionDiagnostics", "omitInspectionDiagnostics", "background"].filter(
        (key: string): boolean => calls[0] !== undefined && Object.hasOwn(calls[0], key),
      ),
      [],
    );
  });
});

function result(speaks: boolean): IAutoMovieDrawResult {
  return {
    pixels: btoa("\u0009\u0008\u0007ÿ"),
    width: 1,
    height: 1,
    labels: [],
    legend: [],
    camera: {
      view: "film",
      projection: "perspective",
      position: { x: 0, y: 1, z: 3 },
      target: { x: 0, y: 1, z: 0 },
      up: { x: 0, y: 1, z: 0 },
      fovDeg: 45,
      metresPerPixel: null,
      near: 0.1,
      far: 100,
    },
    resolved: [],
    ...(speaks ? { voices: [0.4, null] } : {}),
  };
}

function session(): IDrawSession {
  return {
    page: {
      addInitScript: async (): Promise<void> => {},
      goto: async (): Promise<null> => null,
      waitForFunction: async (): Promise<unknown> => true,
      // The page evaluates the session's own task against its globals.
      evaluate: <A, R>(task: (arg: A) => Promise<R>, arg: A): Promise<R> => task(arg),
      close: async (): Promise<void> => {},
    },
    timeout: 1000,
    answered: Promise.resolve(),
    observe: undefined,
    subject: {
      name: "person",
      width: 1,
      height: 1,
      fps: 24,
      durationSeconds: 2,
      views: [],
      drawables: [],
      marks: [],
    },
    renderer: "ANGLE (SwiftShader)",
    backend: "swiftshader; ANGLE (SwiftShader)",
  };
}

async function withDraw<T>(
  draw: (call: IAutoMovieDrawCall) => Promise<IAutoMovieDrawResult>,
  task: () => Promise<T>,
): Promise<T> {
  globalThis.__automovieDraw = {
    describe: async (): Promise<never> => {
      throw new Error("described while drawing");
    },
    draw,
    flow: async (): Promise<never> => {
      throw new Error("measured flow while drawing");
    },
  };
  try {
    return await task();
  } finally {
    globalThis.__automovieDraw = undefined;
  }
}
