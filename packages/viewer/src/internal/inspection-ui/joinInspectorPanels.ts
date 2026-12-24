import type { IAutoMovieViewerInspectorPanel } from "../../inspector/IAutoMovieViewerInspectorPanel";
import { INSPECTOR_PANELS } from "./INSPECTOR_PANELS";

/**
 * The inspector's panels with a host's, in the order of the column.
 *
 * @throws {Error} When two panels have one id.
 */
export function joinInspectorPanels(
  added: readonly IAutoMovieViewerInspectorPanel[] = [],
): IAutoMovieViewerInspectorPanel[] {
  const panels: Map<string, IAutoMovieViewerInspectorPanel> = new Map();
  for (const panel of [...INSPECTOR_PANELS, ...added]) {
    const other: IAutoMovieViewerInspectorPanel | undefined = panels.get(
      panel.id,
    );
    if (other !== undefined)
      throw new Error(
        `The panels "${other.title}" and "${panel.title}" both have the id "${panel.id}".`,
      );
    panels.set(panel.id, panel);
  }
  return [...panels.values()].sort(
    (
      a: IAutoMovieViewerInspectorPanel,
      b: IAutoMovieViewerInspectorPanel,
    ): number => a.order - b.order || (a.id < b.id ? -1 : 1),
  );
}
