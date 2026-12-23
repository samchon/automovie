import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";

import type { IAutoMovieViewerInspectorEdit } from "../../inspector/IAutoMovieViewerInspectorEdit";
import { equalsInspectorValue } from "./equalsInspectorValue";

/**
 * Apply edits in order to a copy of a request.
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
  const next: IAutoMovieCapturePlanRequest = structuredClone(request);
  for (const edit of edits) {
    const dot: number = edit.field.lastIndexOf(".");
    const holder: Record<string, unknown> = (dot === -1
      ? next
      : next[
          edit.field.slice(0, dot) as "inspection" | "budget"
        ]) as unknown as Record<string, unknown>;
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
      next.inspection.shade = first;
  }
  return next;
}
