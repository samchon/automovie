import type { IAutoMovieDialogueMouthTrack } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRenderDrawActivity } from "../../draw/IAutoMovieRenderDrawActivity";
import type { IDrawSession } from "./IDrawSession";
import { speakDrawSession } from "./speakDrawSession";

describe("speakDrawSession", (): void => {
  const track: IAutoMovieDialogueMouthTrack = { fps: 24, lines: [] };

  test("hands the track to the page's draw function and reports the speak stage", async (): Promise<void> => {
    const handed: IAutoMovieDialogueMouthTrack[] = [];
    const activity: IAutoMovieRenderDrawActivity[] = [];
    globalThis.__automovieDraw = {
      describe: async (): Promise<never> => {
        throw new Error("described while speaking");
      },
      speak: async (received: IAutoMovieDialogueMouthTrack): Promise<void> => {
        handed.push(received);
      },
      draw: async (): Promise<never> => {
        throw new Error("drew while speaking");
      },
    };
    try {
      await speakDrawSession(
        session(new Promise<never>((): void => {}), (event: IAutoMovieRenderDrawActivity): void => {
          activity.push(event);
        }),
        track,
      );
    } finally {
      globalThis.__automovieDraw = undefined;
    }
    assert.deepEqual(handed, [track]);
    assert.deepEqual(activity[0], { type: "requested", stage: "speak", budgetMilliseconds: 1000 });
    assert.equal(activity[1]?.type, "acknowledged");
  });

  test("names the subject when the page does not take the mouths within the budget", async (): Promise<void> => {
    await assert.rejects(
      speakDrawSession(
        { ...session(new Promise<never>((): void => {}), undefined), timeout: 20 },
        track,
      ),
      {
        message:
          'Handing the dialogue mouths to subject "person" did not finish within 0.02 s; the browser did not acknowledge completion',
      },
    );
  });
});

function session(
  stalled: Promise<never>,
  observe: ((activity: IAutoMovieRenderDrawActivity) => void) | undefined,
): IDrawSession {
  return {
    page: {
      addInitScript: async (): Promise<void> => {},
      goto: async (): Promise<null> => null,
      waitForFunction: async (): Promise<unknown> => true,
      // The page evaluates the session's own task against its globals, or
      // never answers when no draw function is installed.
      evaluate: <A, R>(task: (arg: A) => Promise<R>, arg: A): Promise<R> =>
        globalThis.__automovieDraw === undefined ? stalled : task(arg),
      close: async (): Promise<void> => {},
    },
    timeout: 1000,
    observe,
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
