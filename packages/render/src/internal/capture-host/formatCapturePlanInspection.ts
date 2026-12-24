import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieInspectionRequest,
} from "@automovie/interface";

import { formatInspectionRequest } from "../inspection-identity/formatInspectionRequest";
import { parseInspectionRequest } from "../inspection-identity/parseInspectionRequest";

/**
 * Write what a capture request inspects besides the pass of each still.
 *
 * A still already names its pass, which a request of one pass spells as the
 * inspection's shade. Two stills of one view and pass therefore show the same
 * thing exactly when this text is equal.
 */
export function formatCapturePlanInspection(
  request: IAutoMovieCapturePlanRequest,
): [key: string, value: string][] {
  const absent: IAutoMovieInspectionRequest = parseInspectionRequest(
    (): undefined => undefined,
  );
  return formatInspectionRequest(
    { ...request.inspection, shade: absent.shade },
    request.passes,
  );
}
