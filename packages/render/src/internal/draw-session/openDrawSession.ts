import type { IAutoMovieDrawDescription } from "@automovie/interface";

import type { AutoMovieRenderDrawSession } from "../../draw/AutoMovieRenderDrawSession";
import type { IAutoMovieRenderDrawPageRequest } from "../../draw/IAutoMovieRenderDrawPageRequest";
import type { ISymbolSlot } from "../scene-assembly/ISymbolSlot";
import { createSymbolSlot } from "../scene-assembly/createSymbolSlot";
import { DRAW_GLOBALS } from "./DRAW_GLOBALS";
import type { IDrawSession } from "./IDrawSession";
import { boundDrawTask } from "./boundDrawTask";
import { observeDrawActivity } from "./observeDrawActivity";

/** Per-transport monotonic session counter keeping binary transfer keys unique per server. */
const TRANSPORT_SESSION_COUNTERS: ISymbolSlot<object, number> =
  createSymbolSlot("automovieDrawSessionCounter");

/**
 * Inject the props, load the draw page, wait for its draw function and
 * describe its subject.
 *
 * Each bounded page operation gets the session timeout. With `progress` the
 * page's own waits have no limit, and the silence of the page is timed instead.
 * When requested,
 * report host requests and their successful completions. When the page stops
 * responding, the last receipt identifies the pending host operation. A
 * rejected open leaves page cleanup with the caller.
 */
export async function openDrawSession(
  props: AutoMovieRenderDrawSession.IOpenProps,
): Promise<IDrawSession> {
  const { page, timeout, observe, progress } = props;
  // Playwright's own limit cannot be restarted; zero turns it off.
  const limit: number = progress === undefined ? timeout : 0;
  function bound<T>(what: string, task: Promise<T>): Promise<T> {
    return progress === undefined
      ? task
      : boundDrawTask(timeout, what, task, progress);
  }
  await page.addInitScript({
    content: `globalThis[${JSON.stringify(DRAW_GLOBALS.props)}] = ${JSON.stringify(props.props)};`,
  });
  await observeDrawActivity(
    observe,
    { stage: "navigate", budgetMilliseconds: timeout },
    () =>
      bound(
        `Loading ${props.url}`,
        page.goto(props.url, { waitUntil: "load", timeout: limit }),
      ),
  );
  try {
    await observeDrawActivity(
      observe,
      { stage: "wait-for-draw", budgetMilliseconds: timeout },
      () =>
        bound(
          "Preparing the subject",
          page.waitForFunction(
            (name: typeof DRAW_GLOBALS.draw): boolean =>
              globalThis[name] !== undefined,
            DRAW_GLOBALS.draw,
            { timeout: limit },
          ),
        ),
    );
  } catch (error) {
    throw new Error(
      `The page at ${props.url} installed no draw function ${progress === undefined ? "within" : "and was silent for"} ${timeout / 1000} s`,
      { cause: error },
    );
  }
  const description: IAutoMovieDrawDescription = await observeDrawActivity(
    observe,
    { stage: "describe", budgetMilliseconds: timeout },
    () =>
      boundDrawTask(
        timeout,
        `Describing the subject at ${props.url}`,
        page.evaluate(
          (
            arg: IAutoMovieRenderDrawPageRequest.IDescribe,
          ): Promise<IAutoMovieDrawDescription> =>
            globalThis[arg.name]!.describe(),
          { kind: "describe", name: DRAW_GLOBALS.draw },
        ),
        progress,
      ),
  );
  return {
    page,
    timeout,
    ...(progress === undefined ? {} : { progress }),
    observe,
    subject: description.subject,
    renderer: description.renderer,
    backend: `${props.backend}; ${description.renderer}`,
    answered: Promise.resolve(),
    ...(props.frameTransport === undefined
      ? {}
      : (() => {
          const nextId: number =
            (TRANSPORT_SESSION_COUNTERS.get(props.frameTransport) ?? 0) + 1;
          TRANSPORT_SESSION_COUNTERS.set(props.frameTransport, nextId);
          return {
            frameTransport: props.frameTransport,
            sessionId: nextId,
            transferSequence: 0,
          };
        })()),
  };
}
