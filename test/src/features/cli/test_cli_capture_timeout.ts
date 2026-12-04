import {
  AutoMovieRenderDrawSession,
  type IAutoMovieRenderDrawActivity,
  type IAutoMovieRenderDrawPage,
} from "@automovie/render";
import assert from "node:assert/strict";

/**
 * A draw session passes its navigation budget to the page. A failed navigation
 * records the request without an acknowledgement and preserves the original error.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the navigation budget, unacknowledged phase and preserved failure.
 * @evidence contracts/development/testing.md#behavioral-verification Drives the draw session with a recording browser page to observe its navigation timeout and its last activity when navigation rejects.
 * @evidence contracts/development/testing.md#independent-expectations Names the literal 600,000 ms budget, the request-only navigation record and the original error identity.
 */
export async function test_cli_capture_timeout(): Promise<void> {
  const timeout: number = 600_000;
  const navigationError: Error = new Error("navigation reached its deadline");
  const activity: IAutoMovieRenderDrawActivity[] = [];
  let navigationTimeout: number | undefined;
  const page: IAutoMovieRenderDrawPage = {
    addInitScript: async (): Promise<void> => {},
    goto: async (
      _url: string,
      options: { waitUntil: "load"; timeout?: number },
    ): Promise<never> => {
      navigationTimeout = options.timeout;
      throw navigationError;
    },
    waitForFunction: async (): Promise<never> => {
      throw new Error("the page did not finish navigation");
    },
    evaluate: async (): Promise<never> => {
      throw new Error("the page did not install its draw function");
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
    (error: unknown): boolean => error === navigationError,
  );
  assert.equal(navigationTimeout, timeout);
  assert.deepEqual(activity, [
    { type: "requested", stage: "navigate", budgetMilliseconds: timeout },
  ]);
}
