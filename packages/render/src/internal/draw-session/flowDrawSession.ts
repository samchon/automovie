import type {
  IAutoMovieDrawFlowCall,
  IAutoMovieDrawFlowResult,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawFunction } from "../../draw/IAutoMovieRenderDrawFunction";
import type { IAutoMovieRenderDrawPageRequest } from "../../draw/IAutoMovieRenderDrawPageRequest";
import { decodeDrawBytes } from "../raster-processing/decodeDrawBytes";
import { DRAW_GLOBALS } from "./DRAW_GLOBALS";
import type { IDrawSession } from "./IDrawSession";
import type { IDrawSessionAnswer } from "./IDrawSessionAnswer";
import { askDrawSession } from "./askDrawSession";
import { observeDrawActivity } from "./observeDrawActivity";

/**
 * Measure one forward optical flow on the session's page, ordered and timed
 * with its draw calls by `askDrawSession`, and return its float pairs: `x`
 * right and `y` down in pixels, one pair per pixel from the top-left, `1e10`
 * in both where the flow is unknown.
 *
 * It rejects when the page's call throws, when it does not answer within the
 * timeout, naming `what`, and when the flow is not the call's raster.
 */
export async function flowDrawSession(
  session: IDrawSession,
  call: IAutoMovieDrawFlowCall,
  what: string,
): Promise<Float32Array> {
  return observeDrawActivity(
    session.observe,
    {
      stage: "draw-flow",
      seconds: call.seconds,
      budgetMilliseconds: session.timeout,
    },
    async (): Promise<Float32Array> => {
      const expectedLength: number = call.width * call.height * 8;
      const { result, raw }: IDrawSessionAnswer<IAutoMovieDrawFlowResult> =
        await askDrawSession(
          session,
          expectedLength,
          what,
          (endpoint: string | undefined): Promise<IAutoMovieDrawFlowResult> =>
            session.page.evaluate(
              (
                arg: IAutoMovieRenderDrawPageRequest.IFlow,
              ): Promise<IAutoMovieDrawFlowResult> => {
                const host: IAutoMovieRenderDrawFunction =
                  globalThis[arg.name]!;
                return host.flow(arg.call, arg.endpoint);
              },
              {
                kind: "flow",
                name: DRAW_GLOBALS.draw,
                call,
                ...(endpoint === undefined ? {} : { endpoint }),
              },
            ),
        );
      if (result.width !== call.width || result.height !== call.height)
        throw new Error(
          `The page measured ${result.width}x${result.height} flow where ${call.width}x${call.height} was asked`,
        );
      const bytes: Uint8Array = raw ?? decodeDrawBytes(result.pixels);
      if (bytes.byteLength !== expectedLength)
        throw new Error(
          `The page returned ${bytes.byteLength} bytes for a ${call.width}x${call.height} flow of ${expectedLength}`,
        );
      // Copied so the float view starts on a four-byte boundary.
      return new Float32Array(new Uint8Array(bytes).buffer);
    },
  );
}
