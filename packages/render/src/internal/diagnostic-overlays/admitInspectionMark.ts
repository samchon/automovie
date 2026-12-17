import type { IAutoMovieMark } from "@automovie/interface";

import type { IBuildInspectionMarksCount } from "./IBuildInspectionMarksCount";

/**
 * The line segments and dots a mark draws, after refusing a malformed mark.
 */
export function admitInspectionMark(
  mark: IAutoMovieMark,
): IBuildInspectionMarksCount {
  function refuse(problem: string): never {
    throw new Error(`Mark "${mark.path}" of kind ${mark.kind} ${problem}`);
  }
  function triples(values: readonly number[], name: string): number {
    if (values.length % 3 !== 0)
      refuse(`holds ${values.length} ${name} components, not xyz triples`);
    return values.length / 3;
  }
  const shape: IAutoMovieMark.IShape = mark.shape;
  if (shape.type === "points") {
    const n: number = triples(shape.points, "point");
    if (n === 0) refuse("has no point");
    return { segments: 0, points: n };
  }
  if (shape.type === "polyline") {
    const n: number = triples(shape.points, "point");
    if (n < 2) refuse(`is a polyline of ${n} places, not two or more`);
    return { segments: n - 1 + (shape.closed ? 1 : 0), points: 0 };
  }
  if (shape.type === "segments") {
    const n: number = triples(shape.points, "point");
    if (n === 0 || n % 2 !== 0)
      refuse(`holds ${n} segment ends, not a positive even number`);
    return { segments: n / 2, points: 0 };
  }
  const n: number = triples(shape.origins, "origin");
  if (triples(shape.vectors, "vector") !== n)
    refuse("has a different number of origins and vectors");
  if (n === 0) refuse("has no arrow");
  return { segments: n * 5, points: 0 };
}
