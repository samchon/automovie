import type {
  IAutoMovieDrawCall,
  IAutoMovieDrawResult,
  IAutoMovieDrawnPicture,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawPageRequest } from "../../draw/IAutoMovieRenderDrawPageRequest";
import { decodeDrawPixels } from "../raster-processing/decodeDrawPixels";
import { DRAW_GLOBALS } from "./DRAW_GLOBALS";
import { DRAW_PACKED_JSON_KEY } from "./DRAW_PACKED_JSON_KEY";
import type { IDrawSession } from "./IDrawSession";
import { boundDrawTask } from "./boundDrawTask";
import { observeDrawActivity } from "./observeDrawActivity";

/**
 * Draw one call on the session's page and decode its picture.
 *
 * When the page exposes the packed draw entry point installed by
 * `installDraw`, receives QOI-compressed Base64 pixels and a flat JSON
 * metadata string to avoid multi-megabyte CDP Base64 and object-graph
 * serialization overhead; test doubles and legacy hosts fall back to `draw`.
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
      const wire: IAutoMovieDrawResult = await boundDrawTask(
        session.timeout,
        what,
        session.page.evaluate(
          (
            arg: IAutoMovieRenderDrawPageRequest.IDraw,
          ): Promise<IAutoMovieDrawResult> => {
            const host = globalThis[arg.name]!;
            const packed: unknown = Reflect.get(host, "__automovieDrawPacked");
            if (typeof packed === "function")
              return (
                packed as (
                  call: IAutoMovieDrawCall,
                ) => Promise<IAutoMovieDrawResult>
              )(arg.call);
            return host.draw(arg.call);
          },
          { kind: "draw", name: DRAW_GLOBALS.draw, call },
        ),
      );
      const packedJson: unknown = Reflect.get(wire, DRAW_PACKED_JSON_KEY);
      const result: IAutoMovieDrawResult =
        typeof packedJson === "string"
          ? {
              ...(JSON.parse(packedJson) as IAutoMovieDrawResult),
              pixels: wire.pixels,
            }
          : wire;
      return { picture: decodeDrawPixels(result, call), result };
    },
  );
}
