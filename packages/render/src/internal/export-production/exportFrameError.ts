import type { IAutoMovieExportError } from "@automovie/interface";

/** Locate a failed world-to-local binding without exposing a scene or a pose. */
export function exportFrameError(
  path: string,
  value: string | number | null,
  expected: string,
): IAutoMovieExportError {
  return {
    domain: "export",
    severity: "error",
    kind: "binding",
    path,
    value,
    expected,
    reason: "The selected frame cannot supply " + expected + ".",
    fix: "Bind the final evaluated hierarchy on the requested clock or split the occurrence.",
  };
}
