import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IStrikingFeintPath } from "./IStrikingFeintPath";

/** Limit the authored gesture progress to its available staged clearance. */
export function readStrikingFeintShare(feint: IStrikingFeintPath, guard: number, girth: number): number {
  const whole: number = AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(feint.end, feint.origin),
    feint.line,
  );
  if (whole <= 1e-6) return feint.declared;
  const clear: number =
    AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(feint.aimed, feint.origin),
      feint.line,
    ) -
    guard -
    feint.reach -
    girth;
  return Math.min(feint.declared, Math.max(0, clear / whole));
}
