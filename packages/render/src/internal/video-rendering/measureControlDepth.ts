import type {
  IAutoMovieDepthRange,
  IAutoMovieDrawDepthResult,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawnVideoProps } from "../../draw/IAutoMovieRenderDrawnVideoProps";
import type { IControlDepth } from "../delivery-verification/IControlDepth";
import { planControlDepth } from "../delivery-verification/planControlDepth";
import { DEFAULT_DEPTH_RANGE } from "../render-modes/DEFAULT_DEPTH_RANGE";
import { readDepthGrey } from "../render-modes/readDepthGrey";

/**
 * The normalization a film's depth channel is drawn with: `relative` for each
 * frame alone, the author's range for the whole film, or one measured range
 * for each shot under the named law.
 *
 * A session that cannot measure keeps the range of a single picture under the
 * `linear` law, and is refused under `inverse`, which needs a near end above
 * zero.
 */
export async function measureControlDepth(
  session: IAutoMovieRenderDrawnVideoProps["session"],
  asked: IAutoMovieRenderDrawnVideoProps.IControlOutput["depth"],
  times: readonly number[],
): Promise<"relative" | IControlDepth> {
  if (asked === "relative") return asked;
  const law: IAutoMovieDepthRange["law"] =
    typeof asked === "object" ? asked.law : (asked ?? "linear");
  const stated: Readonly<IAutoMovieDepthRange> | undefined =
    typeof asked === "object"
      ? asked
      : session.depth === undefined
        ? { ...DEFAULT_DEPTH_RANGE, law }
        : undefined;
  if (stated !== undefined) {
    readDepthGrey(stated);
    return {
      law,
      ranges: [{ frame: 0, nearMetres: stated.near, farMetres: stated.far }],
    };
  }
  const frames: IAutoMovieDrawDepthResult[] = [];
  for (const seconds of times)
    frames.push(
      await session.depth!(
        {
          seconds,
          width: session.subject.width,
          height: session.subject.height,
        },
        `Depth range at ${seconds} s`,
      ),
    );
  return planControlDepth(law, frames);
}
