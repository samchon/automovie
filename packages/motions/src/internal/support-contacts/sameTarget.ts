import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import { sameVector } from "./sameVector";

export function sameTarget(
  a: IAutoMovieMotionHumanSupport.IContact["target"],
  b: IAutoMovieMotionHumanSupport.IContact["target"],
): boolean {
  if (a === b) return true;
  if (a === undefined || b === undefined || a === "on" || b === "on")
    return false;
  switch (a.kind) {
    case "person":
      return (
        b.kind === a.kind && a.subject === b.subject && a.region === b.region
      );
    case "self":
      return b.kind === a.kind && a.region === b.region;
    case "prop":
      return b.kind === a.kind &&
        a.subject === b.subject &&
        a.point === b.point;
    case "point":
      return (
        b.kind === a.kind &&
        a.frame === b.frame &&
        sameVector(a.at, b.at) &&
        sameVector(a.normal, b.normal)
      );
    case "none":
      return b.kind === a.kind && a.line === b.line && a.range === b.range;
  }
}
