import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieDrawCall,
  IAutoMovieDrawResult,
  IAutoMovieDrawnPicture,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawActivity } from "../../draw/IAutoMovieRenderDrawActivity";
import { parseInspectionRequest } from "../inspection-identity/parseInspectionRequest";
import { encodeDrawBase64 } from "../raster-processing/encodeDrawBase64";
import { encodeQoiRgba } from "../raster-processing/encodeQoiRgba";
import { DRAW_PACKED_JSON_KEY } from "./DRAW_PACKED_JSON_KEY";
import { DRAW_PACKED_METHOD } from "./DRAW_PACKED_METHOD";
import { DRAW_QOI_PREFIX } from "./DRAW_QOI_PREFIX";
import { drawSessionCall } from "./drawSessionCall";
import type { IDrawSession } from "./IDrawSession";

describe("drawSessionCall", (): void => {
  const call: IAutoMovieDrawCall = {
    seconds: 0.5,
    view: "film",
    request: parseInspectionRequest((): undefined => undefined),
    width: 2,
    height: 1,
    frame: [0.5],
    scale: 1,
  };

  test("draws through the page's draw function and decodes its pixels, reporting the pass", async (): Promise<void> => {
    const activity: IAutoMovieRenderDrawActivity[] = [];
    const asked: IAutoMovieDrawCall[] = [];
    const drawn: IAutoMovieDrawnPicture = await withDraw(
      async (received: IAutoMovieDrawCall): Promise<IAutoMovieDrawResult> => {
        asked.push(received);
        return result(btoa("\u0001\u0002\u0003ÿ\u0004\u0005\u0006ÿ"));
      },
      (): Promise<IAutoMovieDrawnPicture> =>
        drawSessionCall(
          session((event: IAutoMovieRenderDrawActivity): void => {
            activity.push(event);
          }),
          call,
          "Frame at 0.5 s",
        ),
    );
    assert.deepEqual(asked, [call]);
    assert.deepEqual([...drawn.picture.pixels], [1, 2, 3, 255, 4, 5, 6, 255]);
    assert.deepEqual([drawn.picture.width, drawn.picture.height], [2, 1]);
    assert.equal(drawn.result.pixels, btoa("\u0001\u0002\u0003ÿ\u0004\u0005\u0006ÿ"));
    assert.deepEqual(activity[0], {
      type: "requested",
      stage: "draw-pass",
      seconds: 0.5,
      pass: "beauty",
      budgetMilliseconds: 1000,
    });
    assert.equal(activity[1]?.type, "acknowledged");
  });

  test("refuses a picture of another size than the call asked", async (): Promise<void> => {
    await assert.rejects(
      withDraw(
        async (): Promise<IAutoMovieDrawResult> => ({ ...result(btoa("\u0000\u0000\u0000\u0000")), width: 1 }),
        (): Promise<IAutoMovieDrawnPicture> => drawSessionCall(session(undefined), call, "Frame at 0.5 s"),
      ),
      { message: "The page drew 1x1 pixels where 2x1 were asked" },
    );
  });

  test("unpacks QOI-compressed pixels and flat JSON metadata from the packed draw hook", async (): Promise<void> => {
    const raw: Uint8Array = Uint8Array.from([
      10, 20, 30, 255,
      10, 20, 30, 255,
      10, 20, 30, 255,
      10, 20, 30, 255,
    ]);
    const wideCall: IAutoMovieDrawCall = { ...call, width: 4, height: 1 };
    const encoded: Uint8Array | null = encodeQoiRgba(raw);
    assert.ok(encoded !== null);
    const meta: IAutoMovieDrawResult = {
      ...result(""),
      width: 4,
      height: 1,
      labels: [{ text: "hero", x: 1, y: 0 }],
    };
    const wire: IAutoMovieDrawResult = {
      ...result(`${DRAW_QOI_PREFIX}${encodeDrawBase64(encoded)}`),
      width: 4,
      height: 1,
    };
    Reflect.set(wire, DRAW_PACKED_JSON_KEY, JSON.stringify(meta));
    let packedCalled: boolean = false;
    const drawn: IAutoMovieDrawnPicture = await withDraw(
      async (): Promise<never> => {
        throw new Error("unpacked draw should not be called");
      },
      (): Promise<IAutoMovieDrawnPicture> => {
        Reflect.set(
          globalThis.__automovieDraw!,
          DRAW_PACKED_METHOD,
          async (): Promise<IAutoMovieDrawResult> => {
            packedCalled = true;
            return wire;
          },
        );
        return drawSessionCall(session(undefined), wideCall, "Frame at 0.5 s");
      },
    );
    assert.equal(packedCalled, true);
    assert.deepEqual([...drawn.picture.pixels], [...raw]);
    assert.deepEqual(drawn.result.labels, [{ text: "hero", x: 1, y: 0 }]);
  });
});

function result(pixels: string): IAutoMovieDrawResult {
  return {
    pixels,
    width: 2,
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
  };
}

function session(
  observe: ((activity: IAutoMovieRenderDrawActivity) => void) | undefined,
): IDrawSession {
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
    observe,
    subject: {
      name: "person",
      width: 2,
      height: 1,
      fps: 24,
      durationSeconds: 1,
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
    speak: async (): Promise<void> => {},
    draw,
  };
  try {
    return await task();
  } finally {
    globalThis.__automovieDraw = undefined;
  }
}
