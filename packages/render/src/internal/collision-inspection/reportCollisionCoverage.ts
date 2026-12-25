import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

/**
 * Say of one thing whether its collisions were checked.
 *
 * @param identity The key of what was to be checked.
 * @param obligation Whether the check was required.
 * @param reason Why it was not checked; unused where it was.
 */
export function reportCollisionCoverage(
  coverage: IAutoMovieInspectionDiagnostics.ICoverage[],
  identity: string,
  status: "checked" | IAutoMovieInspectionDiagnostics.IUnperformedCoverage["type"],
  reason: string,
  obligation: boolean,
  location?: Pick<IAutoMovieInspectionDiagnostics.ICoverage, "paths" | "basis">,
): void {
  coverage.push(
    status === "checked"
      ? {
          check: "collision",
          key: identity,
          required: obligation,
          success: true,
          ...location,
        }
      : {
          check: "collision",
          key: identity,
          required: obligation,
          success: false,
          type: status,
          code: reason,
          reason,
          ...location,
        },
  );
}
