import type {
  IAutoMovieCaptureCellComparison,
  IAutoMovieCaptureCellRecord,
} from "@automovie/interface";

import { sameResolvedCamera } from "./sameResolvedCamera";

/**
 * Whether two rows pair, and in which mode, before any pixel is read.
 *
 * A known cause, a missing side, a side that failed to draw, or two stated
 * cameras that resolve differently leave the rows unmatched with the reason.
 * Otherwise they pair: measured as a difference when both name the same
 * backend, side by side when the backends differ or are unstated.
 */
export function decideCaptureComparison(
  round: string,
  old: IAutoMovieCaptureCellRecord | null,
  now: IAutoMovieCaptureCellRecord | null,
  cause: string | undefined,
): IAutoMovieCaptureCellComparison {
  function unmatched(cause: string): IAutoMovieCaptureCellComparison {
    return {
      state: "unmatched",
      current: now?.name ?? null,
      earlier: old?.name ?? null,
      cause,
    };
  }
  if (cause !== undefined) return unmatched(cause);
  if (old === null) return unmatched(`round ${round} has no such cell`);
  if (now === null) return unmatched("this capture has no such cell");
  if (!old.success)
    return unmatched(`round ${round} did not draw it: ${old.cause}`);
  if (!now.success)
    return unmatched(`this capture did not draw it: ${now.cause}`);
  if (
    old.camera !== null &&
    now.camera !== null &&
    !sameResolvedCamera(old.camera, now.camera)
  )
    return unmatched(
      `the resolved cameras differ: ${old.camera} in round ${round} against ${now.camera}`,
    );
  return old.backend !== null && old.backend === now.backend
    ? {
        state: "paired",
        mode: "difference",
        current: now.name,
        earlier: old.name,
        changed: 0,
        ratio: 0,
        maximum: 0,
        bounds: null,
        difference: null,
      }
    : {
        state: "paired",
        mode: "side-by-side",
        current: now.name,
        earlier: old.name,
      };
}
