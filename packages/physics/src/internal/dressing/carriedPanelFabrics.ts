import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieGarmentFabric,
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentSolver,
  IAutoMovieGarmentTopology,
} from "@automovie/interface";

/** Keep each panel's warp and fabric in triangle order before stitching combines rows. */
export function carriedPanelFabrics(
  pattern: IAutoMovieGarmentPattern,
  { panels, indices }: IAutoMovieGarmentTopology,
): Pick<IAutoMovieGarmentSolver.ICarried, "panels" | "thread"> {
  const byName = new Map<string, { x: number; y: number; fabric?: IAutoMovieGarmentFabric }>();
  for (const { id, fabric, grain } of pattern.panels) {
    const { x, y } = grain;
    const length = AutoMovieGeometryMath.hypot(x, y);
    byName.set(id, { x: x / length, y: y / length, ...(fabric && { fabric: structuredClone(fabric) }) });
  }
  if (!byName.size) return {};
  const runs: IAutoMovieGarmentSolver.IPanel[] = [];
  const thread = new Float64Array(indices.length);
  let complete = true;
  for (let i = 0; i < indices.length;) {
    const id: string = panels[indices[i]!]!;
    const piece = byName.get(id);
    if (!piece) complete = false;
    const first: number = i;
    do {
      if (piece) {
        thread[i] = piece.x;
        thread[i + 1] = piece.y;
      }
      i += 3;
    } while (i < indices.length && panels[indices[i]!] === id);
    if (piece?.fabric) runs.push({ from: first / 3, count: (i - first) / 3, fabric: piece.fabric });
  }
  return { ...(complete && { thread }), ...(runs.length && { panels: runs }) };
}
