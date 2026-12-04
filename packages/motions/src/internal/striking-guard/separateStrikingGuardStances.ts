import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Find the floor displacement each posed subject contributes to clear their overlap. */
export function separateStrikingGuardStances(
  axis: IAutoMovieVector3,
  apart: number,
  gap: (step: number) => number,
): IAutoMovieVector3 | null {
  const inside: number = gap(0);
  if (inside >= 0) return null;
  let clear: number = -inside;
  while (gap(clear) < 0 && clear < apart) clear *= 2;
  const step: number = AutoMovieEngineMath.bracketedBisection(
    (s: number): boolean => gap(s) < 0,
    0,
    clear,
    GUARD_SEPARATION_TOLERANCE,
  );
  return AutoMovieEngineVector3.scale(axis, -step / 2);
}

const GUARD_SEPARATION_TOLERANCE: number = 1e-4;
