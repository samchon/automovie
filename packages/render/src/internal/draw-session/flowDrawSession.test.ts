import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieDrawFlowCall,
  IAutoMovieDrawFlowResult,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawActivity } from "../../draw/IAutoMovieRenderDrawActivity";
import type { IAutoMovieRenderDrawFrameTransport } from "../../draw/IAutoMovieRenderDrawFrameTransport";
import type { IDrawSession } from "./IDrawSession";
import { flowDrawSession } from "./flowDrawSession";

describe("flowDrawSession", (): void => {
  const call: IAutoMovieDrawFlowCall = { seconds: 0.5, next: 0.75, width: 2, height: 1 };

  /** Two pixels: one moving (1.5, -2), one unknown. */
  const FLOW: Float32Array = new Float32Array([1.5, -2, 1e10, 1e10]);

  /** {@link FLOW}'s bytes, as the page sends them. */
  const BYTES: Uint8Array = new Uint8Array(FLOW.buffer);

  test("measures through the page's flow function and reports the stage", async (): Promise<void> => {
    const activity: IAutoMovieRenderDrawActivity[] = [];
    const asked: IAutoMovieDrawFlowCall[] = [];
    const flow: Float32Array = await withFlow(
      async (received: IAutoMovieDrawFlowCall): Promise<IAutoMovieDrawFlowResult> => {
        asked.push(received);
        return { width: 2, height: 1, pixels: btoa(String.fromCharCode(...BYTES)) };
      },
      (): Promise<Float32Array> =>
        flowDrawSession(
          session((event: IAutoMovieRenderDrawActivity): void => {
            activity.push(event);
          }),
          call,
          "Flow from 0.5 s",
        ),
    );
    assert.deepEqual(asked, [call]);
    assert.deepEqual([...flow], [...FLOW]);
    assert.deepEqual(activity[0], {
      type: "requested",
      stage: "draw-flow",
      seconds: 0.5,
      budgetMilliseconds: 1000,
    });
  });

  test("takes the flow's bytes through the binary transport without Base64", async (): Promise<void> => {
    const store: Map<string, Uint8Array> = new Map();
    const transport: IAutoMovieRenderDrawFrameTransport = {
      url: (id: string, bytes: number): string => {
        assert.equal(bytes, 16);
        return `http://127.0.0.1:9999/__automovie/frame?id=${id}`;
      },
      take: (id: string): Uint8Array | undefined => store.get(id),
      discard: (id: string): void => {
        store.delete(id);
      },
    };
    const flow: Float32Array = await withFlow(
      async (_received: IAutoMovieDrawFlowCall, endpoint?: string): Promise<IAutoMovieDrawFlowResult> => {
        assert.ok(endpoint !== undefined);
        // An odd offset, as a pooled buffer may hand it.
        const pooled: Uint8Array = new Uint8Array(17);
        pooled.set(BYTES, 1);
        store.set(new URL(endpoint).searchParams.get("id")!, pooled.subarray(1));
        return { width: 2, height: 1, pixels: "" };
      },
      (): Promise<Float32Array> =>
        flowDrawSession(
          { ...session(undefined), frameTransport: transport, sessionId: 3, transferSequence: 0 },
          call,
          "Flow from 0.5 s",
        ),
    );
    assert.deepEqual([...flow], [...FLOW]);
    assert.equal(store.size, 0);
  });

  test("refuses a flow of another raster or length than the call asked", async (): Promise<void> => {
    await assert.rejects(
      withFlow(
        async (): Promise<IAutoMovieDrawFlowResult> => ({ width: 1, height: 1, pixels: "" }),
        (): Promise<Float32Array> => flowDrawSession(session(undefined), call, "Flow from 0.5 s"),
      ),
      { message: "The page measured 1x1 flow where 2x1 was asked" },
    );
    await assert.rejects(
      withFlow(
        async (): Promise<IAutoMovieDrawFlowResult> => ({
          width: 2, height: 1, pixels: btoa(String.fromCharCode(...BYTES.subarray(0, 8))),
        }),
        (): Promise<Float32Array> => flowDrawSession(session(undefined), call, "Flow from 0.5 s"),
      ),
      { message: "The page returned 8 bytes for a 2x1 flow of 16" },
    );
  });
});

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
    answered: Promise.resolve(),
    observe,
    subject: {
      name: "person",
      width: 2,
      height: 1,
      fps: 4,
      durationSeconds: 1,
      views: [],
      drawables: [],
      marks: [],
    },
    renderer: "ANGLE (SwiftShader)",
    backend: "swiftshader; ANGLE (SwiftShader)",
  };
}

async function withFlow<T>(
  flow: (call: IAutoMovieDrawFlowCall, endpoint?: string) => Promise<IAutoMovieDrawFlowResult>,
  task: () => Promise<T>,
): Promise<T> {
  globalThis.__automovieDraw = {
    describe: async (): Promise<never> => {
      throw new Error("described while measuring flow");
    },
    speak: async (): Promise<void> => {},
    draw: async (): Promise<never> => {
      throw new Error("drew while measuring flow");
    },
    flow,
  };
  try {
    return await task();
  } finally {
    globalThis.__automovieDraw = undefined;
  }
}
