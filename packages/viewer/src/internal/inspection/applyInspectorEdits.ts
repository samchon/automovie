import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";

import type { IAutoMovieViewerInspectorEdit } from "../../inspector/IAutoMovieViewerInspectorEdit";
import { equalsInspectorValue } from "./equalsInspectorValue";

/**
 * Apply edits in order to a shallow path copy of a request without cloning
 * untouched branches.
 *
 * The request holds two pairs of fields for one thing. A cue is a way to choose
 * the time, so an edit of the sampling or the events drops it. The inspection's
 * shade is the first pass, so an edit of the shade replaces the passes and an
 * edit of the passes sets the shade. The copy is not checked here.
 */
export function applyInspectorEdits(
  request: IAutoMovieCapturePlanRequest,
  edits: readonly IAutoMovieViewerInspectorEdit[],
): IAutoMovieCapturePlanRequest {
  const next: IAutoMovieCapturePlanRequest = { ...request };
  let copiedInspection: boolean = false;
  let copiedBudget: boolean = false;
  function ensureInspection(): IAutoMovieCapturePlanRequest["inspection"] {
    if (!copiedInspection) {
      next.inspection = { ...next.inspection };
      copiedInspection = true;
    }
    return next.inspection;
  }
  function ensureBudget(): IAutoMovieCapturePlanRequest["budget"] {
    if (!copiedBudget) {
      next.budget = { ...next.budget };
      copiedBudget = true;
    }
    return next.budget;
  }
  for (const edit of edits) {
    const dot: number = edit.field.lastIndexOf(".");
    const holder: Record<string, unknown> = (
      dot === -1
        ? next
        : edit.field.slice(0, dot) === "inspection"
          ? ensureInspection()
          : ensureBudget()
    ) as unknown as Record<string, unknown>;
    const key: string = edit.field.slice(dot + 1);
    if (edit.type === "set") holder[key] = edit.value;
    else {
      const items: readonly unknown[] = holder[key] as readonly unknown[];
      const others: unknown[] = items.filter(
        (item: unknown): boolean => !equalsInspectorValue(item, edit.item),
      );
      if (edit.type === "remove") holder[key] = others;
      else if (others.length === items.length)
        holder[key] = [...items, edit.item];
    }
    if (edit.field === "sampling" || edit.field === "events") delete next.cue;
    if (edit.field === "inspection.shade")
      next.passes = [next.inspection.shade];
    const [first]: readonly string[] = next.passes;
    if (edit.field === "passes" && first !== undefined)
      ensureInspection().shade = first;
  }
  return next;
}
