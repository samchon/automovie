import type { IAutoMovieInspectionRequest } from "@automovie/interface";

/** An inspection with its picture drawn in a pass. */
export function showInspectorPass(
  inspection: IAutoMovieInspectionRequest,
  pass: string,
): IAutoMovieInspectionRequest {
  return inspection.shade === pass
    ? inspection
    : { ...inspection, shade: pass };
}
