import type {
  AutoMovieCompilerSide,
  IAutoMovieRigLoose,
  IAutoMovieStagedLoose,
} from "@automovie/interface";

import { cordSegments } from "./cordSegments";

/**
 * Give each change of origins its own view of the cells, shared by the surface and all its riders.
 *
 * Samples name the original cells. When these recur, the side of the cut selects the view.
 * A sample without a time cannot distinguish two uses of the same cells.
 */
export function prepareLooseBlocks(
  loose: Exclude<IAutoMovieRigLoose, { readonly type: "joints" }>,
  blocks: readonly IAutoMovieStagedLoose[],
): IPrepared {
  const uses: Map<Cells, IUse[]> = new Map();
  let source: Cells = null;
  let view: Cells = null;
  const ordered: IAutoMovieStagedLoose[] = [...blocks].sort(
    (a: IAutoMovieStagedLoose, b: IAutoMovieStagedLoose): number => a.interval.start - b.interval.start,
  );
  for (const [i, block] of ordered.entries()) {
    const cells: Cells = block.cells ?? source;
    const history: IUse[] = uses.get(cells) ?? [];
    if (block.from || cells !== source) {
      if (cells === null || history.length) {
        if (cells) view = cells.subarray();
        else if (loose.type === "cord")
          view = Uint32Array.from(cordSegments(loose, loose.rest.length / 3));
        else view =
          (loose.type === "sheet" ? loose.triangles : loose.tetrahedra).subarray();
      } else view = cells;
      source = cells;
    }
    if (history.length === 0 || history[history.length - 1]!.view !== view) {
      history.push({ start: block.interval.start, view });
      uses.set(cells, history);
    }
    if (cells !== view && (block.from || block.cells || i === 0))
      ordered[i] = { ...block, cells: view! };
  }
  return {
    ordered,
    read: (
      cells: Cells,
      second: number | undefined,
      side: AutoMovieCompilerSide,
    ): Cells | undefined => {
      const history: readonly IUse[] | undefined = uses.get(cells);
      if (!history) return cells;
      if (history.length === 1) return history[0]!.view;
      if (second === undefined) return undefined;
      let low: number = 0;
      let high: number = history.length;
      while (low < high) {
        const mid: number = Math.floor((low + high) / 2);
        const start: number = history[mid]!.start;
        if (second > start || (second === start && side === "right"))
          low = mid + 1;
        else high = mid;
      }
      return history[low - 1]?.view;
    },
  };
}

type Cells = Uint32Array | null;

interface IUse {
  readonly start: number;
  readonly view: Cells;
}

interface IPrepared {
  readonly ordered: readonly IAutoMovieStagedLoose[];
  readonly read: (
    cells: Cells,
    second: number | undefined,
    side: AutoMovieCompilerSide,
  ) => Cells | undefined;
}
