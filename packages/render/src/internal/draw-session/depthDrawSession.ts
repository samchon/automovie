import type {
  IAutoMovieDrawDepthCall,
  IAutoMovieDrawDepthResult,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawFunction } from "../../draw/IAutoMovieRenderDrawFunction";
import type { IAutoMovieRenderDrawPageRequest } from "../../draw/IAutoMovieRenderDrawPageRequest";
import { DRAW_GLOBALS } from "./DRAW_GLOBALS";
import type { IDrawSession } from "./IDrawSession";
import { boundDrawTask } from "./boundDrawTask";
import { observeDrawActivity } from "./observeDrawActivity";

/**
 * Measure the visible depth of one film second on the session's page, once its
 * earlier draw calls have answered.
 *
 * It rejects when the page's call throws or does not answer within the
 * timeout, naming `what`.
 */
export async function depthDrawSession(
  session: IDrawSession,
  call: IAutoMovieDrawDepthCall,
  what: string,
): Promise<IAutoMovieDrawDepthResult> {
  return observeDrawActivity(
    session.observe,
    {
      stage: "measure-depth",
      seconds: call.seconds,
      budgetMilliseconds: session.timeout,
    },
    async (): Promise<IAutoMovieDrawDepthResult> => {
      await session.answered;
      return boundDrawTask(
        session.timeout,
        what,
        session.page.evaluate(
          (
            arg: IAutoMovieRenderDrawPageRequest.IDepth,
          ): Promise<IAutoMovieDrawDepthResult> => {
            const host: IAutoMovieRenderDrawFunction = globalThis[arg.name]!;
            if (host.depth === undefined)
              throw new Error("The draw page measures no depth.");
            return host.depth(arg.call);
          },
          { kind: "depth", name: DRAW_GLOBALS.draw, call },
        ),
        session.progress,
      );
    },
  );
}
