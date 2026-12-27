import assert from "node:assert/strict";
import { setImmediate } from "node:timers/promises";
import { describe, test } from "vitest";
import { PerspectiveCamera, Scene } from "three";

import {
  AutoMovieRenderDraw,
  AutoMovieRenderInspectionRequest,
  type IAutoMovieRenderDrawFunction,
  type IAutoMovieRenderDrawGlobal,
  type IAutoMovieRenderDrawScene,
} from "../../index";

describe("installDraw", (): void => {
  test("prepares inspection once during description and releases a refused mount before WebGL", async (): Promise<void> => {
    const events: string[] = [];
    const target: IAutoMovieRenderDrawGlobal = {
      __automovieMotionProgress(event): void {
        if (event.type === "stage") events.push(event.stage);
      },
    };
    AutoMovieRenderDraw.installAutoMovieDraw(() => ({
      film: {
        create: async (): Promise<IAutoMovieRenderDrawScene> => ({
          scene: new Scene(), camera: new PerspectiveCamera(),
          width: 4, height: 4, fps: 24, durationSeconds: 1,
          seek: async (): Promise<void> => {},
          prepareInspection(mode: "draw" | "preflight"): void {
            events.push(mode);
            throw new Error("verdict refused");
          },
          dispose(): void { events.push("disposed"); },
        }),
      },
    }), target);
    await assert.rejects(target.__automovieDraw!.describe(), /verdict refused/u);
    await assert.rejects(target.__automovieDraw!.describe(), /verdict refused/u);
    assert.deepEqual(events, ["create", "inspection", "draw", "disposed"]);
  });

  test("releases the scene once when the page cannot make a renderer, and names that cause first", async (): Promise<void> => {
    // A page of the host process has no document, so no canvas can be made.
    const retirement: Error = new Error("scene kept a resource");
    async function describe(dispose: () => void): Promise<unknown> {
      const page: IAutoMovieRenderDrawGlobal = {};
      AutoMovieRenderDraw.installAutoMovieDraw(() => ({
        film: {
          create: async (): Promise<IAutoMovieRenderDrawScene> => ({
            scene: new Scene(), camera: new PerspectiveCamera(),
            width: 4, height: 4, fps: 24, durationSeconds: 1,
            seek: async (): Promise<void> => {},
            dispose,
          }),
        },
      }), page);
      return page.__automovieDraw!.describe().then(
        (): never => assert.fail("a renderer was made without a document"),
        (error: unknown): unknown => error,
      );
    }
    let released: number = 0;
    const alone: unknown = await describe((): void => { ++released; });
    assert.equal(released, 1);
    assert.ok(alone instanceof Error && !(alone instanceof AggregateError));

    const both: unknown = await describe((): void => { throw retirement; });
    assert.ok(both instanceof AggregateError);
    assert.deepEqual(both.errors.map(String), [String(alone), String(retirement)]);
    assert.equal(both.errors[1], retirement);
  });

  test("leaves an unused draw page unprepared, even after it is hidden", async (): Promise<void> => {
    let offers: number = 0;
    let hide: (() => void) | undefined;
    const page: IAutoMovieRenderDrawGlobal = {
      addEventListener: (_type: "pagehide", listener: () => void): void => {
        hide = listener;
      },
    };
    AutoMovieRenderDraw.installAutoMovieDraw(() => {
      offers++;
      return {
        starter: { create: () => new Promise<IAutoMovieRenderDrawScene>(() => {}) },
      };
    }, page);
    assert.equal(offers, 0);
    hide!();
    await assert.rejects(page.__automovieDraw!.describe(), /closed/u);
    assert.equal(offers, 0);
  });

  test("shares one failed preparation between concurrent calls and starts no work on hide", async (): Promise<void> => {
    const failure: Error = new Error("scene preparation failed");
    let preparations: number = 0;
    let hide: (() => void) | undefined;
    const page: IAutoMovieRenderDrawGlobal = {
      addEventListener: (_type: "pagehide", listener: () => void): void => {
        hide = listener;
      },
    };
    AutoMovieRenderDraw.installAutoMovieDraw(
      () => ({
        starter: {
          create: async (): Promise<IAutoMovieRenderDrawScene> => {
            preparations++;
            throw failure;
          },
        },
      }),
      page,
    );
    const draw: IAutoMovieRenderDrawFunction = page.__automovieDraw!;
    const described: ReturnType<IAutoMovieRenderDrawFunction["describe"]> = draw.describe();
    const drawn: ReturnType<IAutoMovieRenderDrawFunction["draw"]> = draw.draw({
      seconds: 0,
      view: "film",
      request: AutoMovieRenderInspectionRequest.parseRequest((): undefined => undefined),
      width: 1,
      height: 1,
      frame: [0],
      scale: 1,
    });
    await Promise.all([
      assert.rejects(described, (error: unknown): boolean => error === failure),
      assert.rejects(drawn, (error: unknown): boolean => error === failure),
    ]);
    assert.equal(preparations, 1);

    hide!();
    await setImmediate();
    assert.equal(preparations, 1);
  });
});

test("a scene that arrives after pagehide is released before inspection", async () => {
  let hide!: () => void;
  let start!: () => void;
  let finish!: () => void;
  const started = new Promise<void>((resolve) => { start = resolve; });
  const prepared = new Promise<void>((resolve) => { finish = resolve; });
  const events: string[] = [];
  const target: IAutoMovieRenderDrawGlobal = {
    addEventListener: (_type, listener) => { hide = listener; },
  };
  AutoMovieRenderDraw.installAutoMovieDraw(() => ({
    film: {
      create: async (): Promise<IAutoMovieRenderDrawScene> => {
        start();
        await prepared;
        return {
          scene: new Scene(), camera: new PerspectiveCamera(),
          width: 4, height: 4, fps: 24, durationSeconds: 1,
          seek: async () => {},
          prepareInspection(): void { events.push("inspection"); },
          dispose(): void { events.push("dispose"); },
        };
      },
    },
  }), target);
  const call = target.__automovieDraw!.describe();
  await started;
  hide();
  finish();
  await assert.rejects(call, /closed/u);
  assert.deepEqual(events, ["dispose"]);
});
