import type { IAutoMovieMark } from "@automovie/interface";

import type { IBuiltAnalysisOverlay } from "./IBuiltAnalysisOverlay";
import { arrowLines } from "./arrowLines";
import { markChanged } from "./markChanged";

/**
 * Rewrite one anchor's vertex buffers from its marks' current coordinates.
 */
export function writeAnalysisOverlay(entry: IBuiltAnalysisOverlay): void {
  let line: number = 0;
  let dot: number = 0;
  function segment(values: readonly number[], a: number, b: number): void {
    entry.lines.set(
      [
        values[a * 3]!,
        values[a * 3 + 1]!,
        values[a * 3 + 2]!,
        values[b * 3]!,
        values[b * 3 + 1]!,
        values[b * 3 + 2]!,
      ],
      line * 6,
    );
    line++;
  }
  for (const mark of entry.marks) {
    const shape: IAutoMovieMark.IShape = mark.shape;
    if (shape.type === "points") {
      entry.dots.set(shape.points, dot * 3);
      dot += shape.points.length / 3;
    } else if (shape.type === "polyline") {
      const n: number = shape.points.length / 3;
      for (let i: number = 0; i + 1 < n; i++) segment(shape.points, i, i + 1);
      if (shape.closed) segment(shape.points, n - 1, 0);
    } else if (shape.type === "segments")
      for (let i: number = 0; i < shape.points.length / 3; i += 2)
        segment(shape.points, i, i + 1);
    else
      for (let i: number = 0; i < shape.origins.length / 3; i++) {
        const arrow: number[] = arrowLines(shape.origins, shape.vectors, i);
        for (let s: number = 0; s < 5; s++) segment(arrow, s * 2, s * 2 + 1);
      }
  }

  for (const object of [entry.strokes, entry.points])
    if (object !== null) markChanged(object.geometry);
}
