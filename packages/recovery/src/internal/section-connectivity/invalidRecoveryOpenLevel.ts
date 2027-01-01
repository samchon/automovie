import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IAutoMovieRecoveryMeshSections } from "../contracts";

/** Return the first level that does not address two adjacent saved stations. */
export function invalidRecoveryOpenLevel(bundle: IAutoMovieRecoveryMeshSections): number | null {
  if (!bundle.levels?.length) return null;
  const positions: Map<number, number> = new Map();
  for (const [i, section] of bundle.loft.sections.entries())
    positions.set(section.coordinateMm, i);
  for (const [i, level] of bundle.levels.entries()) {
    const start: number | undefined = positions.get(level.beforeMm);
    const ordered: boolean = level.beforeMm >= -Number.MAX_VALUE &&
      level.beforeMm < level.afterMm && level.afterMm <= Number.MAX_VALUE;
    if (start === undefined || !ordered || !Object.is(level.coordinateMm, level.beforeMm) ||
      !Object.is(level.afterMm, AutoMovieGeometryMath.adjacentFloat64(level.beforeMm, true)) ||
      !Object.is(bundle.loft.sections[start]?.coordinateMm, level.beforeMm) ||
      !Object.is(bundle.loft.sections[start + 1]?.coordinateMm, level.afterMm))
      return i;
    for (const side of ["before", "after"] as const) {
      const count: number = bundle.reports[start + (side === "before" ? 0 : 1)]!.open.length;
      const seen: Set<number> = new Set();
      for (const piece of level.pieces ?? [])
        for (const arc of piece[side]) {
          if (!Number.isSafeInteger(arc) || arc < 0 || arc >= count || seen.has(arc))
            return i;
          seen.add(arc);
        }
    }
  }
  return null;
}
