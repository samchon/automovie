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
  const lines: Float32Array = entry.lines;
  function segment(values: readonly number[], a: number, b: number): void {
    const out: number = line * 6;
    const a3: number = a * 3;
    const b3: number = b * 3;
    lines[out] = values[a3]!;
    lines[out + 1] = values[a3 + 1]!;
    lines[out + 2] = values[a3 + 2]!;
    lines[out + 3] = values[b3]!;
    lines[out + 4] = values[b3 + 1]!;
    lines[out + 5] = values[b3 + 2]!;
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

  if (entry.strokes !== null) markChanged(entry.strokes.geometry);
  if (entry.points !== null) markChanged(entry.points.geometry);
}
