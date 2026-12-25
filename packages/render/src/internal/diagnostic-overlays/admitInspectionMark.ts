import type { IAutoMovieMark } from "@automovie/interface";

import type { IBuildInspectionMarksCount } from "./IBuildInspectionMarksCount";

/**
 * The line segments and dots a mark draws, or none and the problem of a mark whose
 * coordinates make no shape.
 */
export function admitInspectionMark(
  mark: IAutoMovieMark,
): IBuildInspectionMarksCount {
  const { shape }: IAutoMovieMark = mark;
  const problem: string | null = findProblem(shape);
  if (problem !== null)
    return { segments: 0, points: 0, problem: `Mark "${mark.path}" of kind ${mark.kind} ${problem}` };
  if (shape.type === "arrows")
    return { segments: (shape.origins.length / 3) * 5, points: 0 };
  const n: number = shape.points.length / 3;
  if (shape.type === "points") return { segments: 0, points: n };
  if (shape.type === "polyline")
    return { segments: n - 1 + (shape.closed ? 1 : 0), points: 0 };
  return { segments: n / 2, points: 0 };
}

function findProblem(shape: IAutoMovieMark.IShape): string | null {
  function broken(values: readonly number[], name: string): string | null {
    return values.length % 3 === 0
      ? null
      : `holds ${values.length} ${name} components, not xyz triples`;
  }
  if (shape.type === "arrows") {
    const { origins, vectors } = shape;
    return broken(origins, "origin") ?? broken(vectors, "vector") ??
      (origins.length !== vectors.length ? "has a different number of origins and vectors"
        : origins.length === 0 ? "has no arrow" : null);
  }
  const torn: string | null = broken(shape.points, "point");
  if (torn !== null) return torn;
  const n: number = shape.points.length / 3;
  if (shape.type === "points") return n === 0 ? "has no point" : null;
  if (shape.type === "polyline")
    return n < 2 ? `is a polyline of ${n} places, not two or more` : null;
  return n === 0 || n % 2 !== 0
    ? `holds ${n} segment ends, not a positive even number`
    : null;
}
