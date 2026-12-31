import type { IAutoMovieTolerance } from "@automovie/interface";

import type { IFindingReport } from "../findings/IFindingReport";

/** Metres and degrees that count as met when the request admits none. A guess, which the finding names. */
const [NEAR, CLOSE]: readonly [number, number] = [0.001, 0.1];

/** Take the errors that count as met, and tell when the request admits none. */
export function checkFlightTolerance(
  report: IFindingReport,
  { distance, angle }: IAutoMovieTolerance,
): {
  /** Metres. */
  readonly near: number;

  /** Degrees. */
  readonly degrees: number;
} {
  const near: number = distance > 0 ? distance : NEAR;
  const degrees: number = angle > 0 ? angle : CLOSE;
  if (near !== distance || degrees !== angle)
    report.tell("range", [distance, angle], "tolerances above 0", `Without an error that counts as met no search ends. ${near} metres and ${degrees} degrees are taken.`, "Give a distance and an angle above 0.");
  return { near, degrees };
}
