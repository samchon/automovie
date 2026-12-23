import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieInspectionRequest,
} from "@automovie/interface";
import { AutoMovieRenderCapture } from "@automovie/render";

/**
 * The renderer's own request for an empty address with the given members
 * replaced, so a suite states only what it is about. The renderer owns the
 * defaults and its tests write them out.
 */
export function createCaptureRequest(
  overrides: Partial<Omit<IAutoMovieCapturePlanRequest, "inspection">> = {},
  inspection: Partial<IAutoMovieInspectionRequest> = {},
): IAutoMovieCapturePlanRequest {
  const empty: IAutoMovieCapturePlanRequest =
    AutoMovieRenderCapture.parsePlanAddress("");
  return {
    ...empty,
    ...overrides,
    inspection: { ...empty.inspection, ...inspection },
  };
}
