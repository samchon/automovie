import { listFrameSeconds } from "../influence/listFrameSeconds";
import type { ILooseCase } from "./ILooseCase";

/** List all knots of what leads and of the laws between two seconds, in order. Between two of them every curve is one cubic. */
export function listPieceKnots(
  { movers, shifts, laws }: Pick<ILooseCase, "movers" | "shifts" | "laws">,
  start: number,
  end: number,
): readonly number[] {
  return [
    ...[...movers, ...shifts].map(({ move }) => move),
    ...laws.flatMap(({ law }) =>
      law.type === "fluid"
        ? [law.size, law.surface, law.level ?? null]
        : [law.size, law.in]),
  ].flatMap((source) => listFrameSeconds(source, start, end))
    .filter((second) => second > start && second < end)
    .sort((a, b) => a - b);
}
