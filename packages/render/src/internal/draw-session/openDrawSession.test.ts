import assert from "node:assert/strict";
import { afterEach, describe, test, vi } from "vitest";
import type {
  IAutoMovieCaptureSubject,
  IAutoMovieDrawDescription,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawActivity } from "../../draw/IAutoMovieRenderDrawActivity";
import type { IAutoMovieRenderDrawPage } from "../../draw/IAutoMovieRenderDrawPage";
import type { IDrawSession } from "./IDrawSession";
import { openDrawSession } from "./openDrawSession";

describe("openDrawSession", (): void => {
  afterEach((): void => void vi.useRealTimers());

  test("bounds navigation by the session budget and rejects with the navigation error", async (): Promise<void> => {
    const timeout: number = 600_000;
    const failure: Error = new Error("navigation reached its deadline");
    const activity: IAutoMovieRenderDrawActivity[] = [];
    const navigations: { url: string; timeout?: number }[] = [];
    const page: IAutoMovieRenderDrawPage = {
      addInitScript: async (): Promise<void> => {},
      goto: async (
        url: string,
        options: { waitUntil: "load"; timeout?: number },
      ): Promise<never> => {
        navigations.push({ url, timeout: options.timeout });
        throw failure;
      },
      waitForFunction: async (): Promise<never> => {
        throw new Error("waited after a failed navigation");
      },
      evaluate: async (): Promise<never> => {
        throw new Error("evaluated after a failed navigation");
      },
      close: async (): Promise<void> => {},
    };
    await assert.rejects(
      openDrawSession({
        page,
        url: "http://127.0.0.1/index.html",
        props: { subject: "person", props: null },
        backend: "test",
        timeout,
        observe: (event: IAutoMovieRenderDrawActivity): void => {
          activity.push(event);
        },
      }),
      (error: unknown): boolean => error === failure,
    );
    assert.deepEqual(navigations, [
      { url: "http://127.0.0.1/index.html", timeout },
    ]);
    assert.deepEqual(activity, [
      { type: "requested", stage: "navigate", budgetMilliseconds: timeout },
    ]);
  });

  test("injects the props before loading and records the backend after the renderer string", async (): Promise<void> => {
    const subject: IAutoMovieCaptureSubject = {
      name: "person",
      width: 320,
      height: 180,
      fps: 24,
      durationSeconds: 2,
      views: [],
      drawables: [],
      marks: [],
    };
    const description: IAutoMovieDrawDescription = {
      subject,
      renderer: "ANGLE (SwiftShader)",
    };
    const scripts: string[] = [];
    const page: IAutoMovieRenderDrawPage = {
      addInitScript: async (script: { content: string }): Promise<void> => {
        scripts.push(script.content);
      },
      goto: async (): Promise<null> => null,
      waitForFunction: async <T>(
        predicate: (arg: T) => unknown,
        arg: T,
      ): Promise<unknown> => predicate(arg),
      // The page evaluates the session's own task against its globals.
      evaluate: <A, R>(task: (arg: A) => Promise<R>, arg: A): Promise<R> =>
        task(arg),
      close: async (): Promise<void> => {},
    };
    globalThis.__automovieDraw = {
      describe: async (): Promise<IAutoMovieDrawDescription> => description,
      draw: async (): Promise<never> => {
        throw new Error("drew while opening");
      },
      flow: async (): Promise<never> => {
        throw new Error("measured flow while opening");
      },
    };
    let session: IDrawSession;
    try {
      session = await openDrawSession({
        page,
        url: "http://127.0.0.1/index.html",
        props: { subject: "person", props: { seed: 3 } },
        backend: "swiftshader; Chromium 131",
        timeout: 1000,
      });
    } finally {
      globalThis.__automovieDraw = undefined;
    }
    assert.deepEqual(scripts, [
      'globalThis["__automovieDrawProps"] = {"subject":"person","props":{"seed":3}};',
    ]);
    assert.equal(session.subject, subject);
    assert.equal(session.renderer, "ANGLE (SwiftShader)");
    assert.equal(session.backend, "swiftshader; Chromium 131; ANGLE (SwiftShader)");
    assert.equal(session.timeout, 1000);
  });

  test("times the silence of a page that reports, not its whole preparation", async (): Promise<void> => {
    const limits: (number | undefined)[] = [];
    const page: IAutoMovieRenderDrawPage = {
      addInitScript: async (): Promise<void> => {},
      goto: async (_url: string, options: { timeout?: number }): Promise<null> => {
        limits.push(options.timeout);
        return null;
      },
      waitForFunction: <T>(
        _predicate: (arg: T) => unknown,
        _arg: T,
        options: { timeout: number },
      ): Promise<unknown> => {
        limits.push(options.timeout);
        return new Promise<unknown>((): void => {});
      },
      evaluate: async (): Promise<never> => {
        throw new Error("described without a draw function");
      },
      close: async (): Promise<void> => {},
    };
    let listening: number = 0;
    vi.useFakeTimers();
    const refused: Promise<void> = assert.rejects(
      openDrawSession({
        page,
        url: "http://127.0.0.1/page.html",
        props: { subject: null, props: null },
        backend: "test",
        timeout: 20,
        progress: (): (() => void) => {
          ++listening;
          return (): void => {};
        },
      }),
      {
        message:
          "The page at http://127.0.0.1/page.html installed no draw function and was silent for 0.02 s",
      },
    );
    await vi.advanceTimersByTimeAsync(20);
    await refused;
    assert.deepEqual(limits, [0, 0]);
    assert.equal(listening, 2);
  });

  test("names the page that installed no draw function within the budget", async (): Promise<void> => {
    const cause: Error = new Error("timed out");
    const page: IAutoMovieRenderDrawPage = {
      addInitScript: async (): Promise<void> => {},
      goto: async (): Promise<null> => null,
      waitForFunction: async (): Promise<never> => {
        throw cause;
      },
      evaluate: async (): Promise<never> => {
        throw new Error("described without a draw function");
      },
      close: async (): Promise<void> => {},
    };
    await assert.rejects(
      openDrawSession({
        page,
        url: "http://127.0.0.1/page.html",
        props: { subject: null, props: null },
        backend: "test",
        timeout: 2500,
      }),
      (error: unknown): boolean =>
        error instanceof Error &&
        error.message ===
          "The page at http://127.0.0.1/page.html installed no draw function within 2.5 s" &&
        error.cause === cause,
    );
  });
});
