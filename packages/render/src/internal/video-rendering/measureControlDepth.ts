import type {
  IAutoMovieDepthRange,
  IAutoMovieDrawDepthResult,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawnVideoProps } from "../../draw/IAutoMovieRenderDrawnVideoProps";
import type { IControlDepth } from "../delivery-verification/IControlDepth";
import { planControlDepth } from "../delivery-verification/planControlDepth";
import { readDepthGrey } from "../render-modes/readDepthGrey";

/**
 * The normalization a film's depth channel is drawn with: `relative` for each
 * frame alone, the author's range for the whole film, or one measured range
 * for each shot under the named law.
 *
 * A session that cannot measure draws each frame over its own range, which the
 * convention record then states.
 */
export async function measureControlDepth(
  session: IAutoMovieRenderDrawnVideoProps["session"],
  asked: IAutoMovieRenderDrawnVideoProps.IControlOutput["depth"],
  times: readonly number[] | { readonly length: number; at(index: number): number },
): Promise<"relative" | IControlDepth> {
  if (typeof asked === "object") {
    readDepthGrey(asked);
    return {
      law: asked.law,
      ranges: [{ frame: 0, nearMetres: asked.near, farMetres: asked.far }],
    };
  }
  if (asked === "relative" || session.depth === undefined) return "relative";
  const law: IAutoMovieDepthRange["law"] = asked ?? "linear";
  const frames: IAutoMovieDrawDepthResult[] = [];
  for (let index: number = 0; index < times.length; ++index) {
    const seconds: number = Array.isArray(times) ? times[index]! : times.at(index)!;
    frames.push(
      await session.depth(
        {
          seconds,
          width: session.subject.width,
          height: session.subject.height,
        },
        `Depth range at ${seconds} s`,
      ),
    );
  }
  return planControlDepth(law, frames);
}
