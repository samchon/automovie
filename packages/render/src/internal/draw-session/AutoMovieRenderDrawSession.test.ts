import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieRenderDrawSession } from "./AutoMovieRenderDrawSession";
import type { IAutoMovieRenderDrawActivity } from "../../draw/IAutoMovieRenderDrawActivity";
import type { IAutoMovieRenderDrawPage } from "../../draw/IAutoMovieRenderDrawPage";

describe("AutoMovieRenderDrawSession.open", (): void => {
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
      AutoMovieRenderDrawSession.open({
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
});
