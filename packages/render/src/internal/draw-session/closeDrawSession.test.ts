import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { closeDrawSession } from "./closeDrawSession";
import type { IDrawSession } from "./IDrawSession";

describe("closeDrawSession", (): void => {
  test("closes the session's page", async (): Promise<void> => {
    let open: boolean = true;
    const session: IDrawSession = {
      page: {
        addInitScript: async (): Promise<void> => {},
        goto: async (): Promise<null> => null,
        waitForFunction: async (): Promise<unknown> => true,
        evaluate: async (): Promise<never> => {
          throw new Error("evaluated while closing");
        },
        close: async (): Promise<void> => {
          open = false;
        },
      },
      timeout: 1000,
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
    await closeDrawSession(session);
    assert.equal(open, false);
  });

  test("rejects with the page's close failure", async (): Promise<void> => {
    const failure: Error = new Error("browser gone");
    await assert.rejects(
      closeDrawSession({
        page: {
          addInitScript: async (): Promise<void> => {},
          goto: async (): Promise<null> => null,
          waitForFunction: async (): Promise<unknown> => true,
          evaluate: async (): Promise<never> => {
            throw new Error("evaluated while closing");
          },
          close: async (): Promise<never> => {
            throw failure;
          },
        },
        timeout: 1000,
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
        renderer: "",
        backend: "",
      }),
      (error: unknown): boolean => error === failure,
    );
  });
});
