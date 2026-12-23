import type {
  IAutoMovieInspectionKind,
  IAutoMovieListInspectionKindsProps,
} from "@automovie/interface";

import { INSPECTION_KINDS } from "./INSPECTION_KINDS";
import { INSPECTION_TEXTS } from "./INSPECTION_TEXTS";

/**
 * List the styled kinds for the supplied marks and the measurements available
 * under the current request. Each entry has a label and default colour.
 *
 * The supplied marks' kinds come first, in the order they first appear, with
 * the label and colour of their first mark. The inspection's own kinds follow
 * in `AutoMovieRenderInspectionKinds` order: `edge` and the `defect/<kind>` kinds
 * always, since every mesh has them, except `defect/sliver`, which exists only
 * while the request sets a sliver limit, `trail` and `trail/now` only while the
 * request names a trail, and the `grid` kinds only while the request sets a
 * grid. A supplied kind that has an inspection kind's name is listed once, as
 * supplied.
 *
 * `listInspectionKindOptions` adds lifetime declarations to these
 * styled kinds for request admission and the inspector panel.
 */
export function listInspectionKinds(
  props: IAutoMovieListInspectionKindsProps,
): IAutoMovieInspectionKind[] {
  const kinds: Map<string, IAutoMovieInspectionKind> = new Map<
    string,
    IAutoMovieInspectionKind
  >();
  for (const mark of props.marks)
    if (!kinds.has(mark.kind))
      kinds.set(mark.kind, {
        kind: mark.kind,
        label: mark.label,
        color: mark.color,
      });
  for (const [kind, entry] of Object.entries(INSPECTION_KINDS)) {
    if (
      entry.request !== undefined &&
      !INSPECTION_TEXTS[entry.request].write(props.request[entry.request] as never)
    )
      continue;
    if (!kinds.has(kind))
      kinds.set(kind, { kind, label: entry.label, color: entry.color });
  }
  return [...kinds.values()];
}
