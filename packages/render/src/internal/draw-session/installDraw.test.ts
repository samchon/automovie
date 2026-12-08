import assert from "node:assert/strict";
import { setImmediate } from "node:timers/promises";
import { describe, test } from "vitest";

import {
  AutoMovieRenderDraw,
  AutoMovieRenderInspectionRequest,
  type IAutoMovieRenderDrawFunction,
  type IAutoMovieRenderDrawGlobal,
  type IAutoMovieRenderDrawScene,
} from "../../index";

describe("installDraw", (): void => {
  test("leaves an unused draw page unprepared, even after it is hidden", (): void => {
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
