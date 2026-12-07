import type {
  IAutoMovieDrawCall,
  IAutoMovieDrawResult,
  IAutoMovieDrawnPicture,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawPageRequest } from "../../draw/IAutoMovieRenderDrawPageRequest";
import { decodeDrawPixels } from "../raster-processing/decodeDrawPixels";
import { boundDrawTask } from "./boundDrawTask";
import { DRAW_GLOBALS } from "./DRAW_GLOBALS";
import type { IDrawSession } from "./IDrawSession";
import { observeDrawActivity } from "./observeDrawActivity";

/**
 * Draw one call on the session's page and decode its picture.
 *
 * It rejects when the page's draw throws, when it does not answer within the
 * timeout, naming `what`, and when the picture is not the call's raster.
 */
export async function drawSessionCall(
  session: IDrawSession,
  call: IAutoMovieDrawCall,
  what: string,
): Promise<IAutoMovieDrawnPicture> {
  return observeDrawActivity(
    session.observe,
    {
      stage: "draw-pass",
      seconds: call.seconds,
      pass: call.request.shade,
      budgetMilliseconds: session.timeout,
    },
    async (): Promise<IAutoMovieDrawnPicture> => {
      const result: IAutoMovieDrawResult = await boundDrawTask(
        session.timeout,
        what,
        session.page.evaluate(
          (
            arg: IAutoMovieRenderDrawPageRequest.IDraw,
          ): Promise<IAutoMovieDrawResult> =>
            globalThis[arg.name]!.draw(arg.call),
          { kind: "draw", name: DRAW_GLOBALS.draw, call },
        ),
      );
      return { picture: decodeDrawPixels(result, call), result };
    },
  );
}
