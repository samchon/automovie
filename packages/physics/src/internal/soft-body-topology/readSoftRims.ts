import type {
  IAutoMovieConstraintError,
  IAutoMovieMotionIndexedCloth,
} from "@automovie/interface";

import { placementError } from "../inspection/placementError";
import { measureSoftDomainPieces } from "./measureSoftDomainPieces";

/** Follow each named rim of a sewn cloth from its marker along the faces' winding. */
export function readSoftRims(domain: IAutoMovieMotionIndexedCloth): {
  rims: Map<string, number[]>;
  errors: IAutoMovieConstraintError[];
} {
  const rims: Map<string, number[]> = new Map();
  const errors: IAutoMovieConstraintError[] = [];
  if (!domain.rims) return { rims, errors };
  const cycles: number[][] = measureSoftDomainPieces(domain).flatMap(
    (piece) => piece.boundaryCycles ?? [],
  );
  for (const [name, marker] of Object.entries(domain.rims)) {
    const matches: number[][] = cycles.filter((cycle) =>
      cycle.includes(marker),
    );
    if (matches.length !== 1 || !name.trim()) {
      errors.push(
        placementError(
          "rims." + name,
          marker,
          "a named marker on one directed boundary",
        ),
      );
      continue;
    }
    const cycle: number[] = matches[0]!;
    const start: number = cycle.indexOf(marker);
    rims.set(name, cycle.slice(start).concat(cycle.slice(0, start)));
  }
  return { rims, errors };
}
