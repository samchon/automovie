import type { IAutoMovieInspectionKindStyle } from "@automovie/interface";

import { INSPECTION_PALETTE } from "./INSPECTION_PALETTE";

/**
 * The mark kinds the inspection itself produces, with the legend label and
 * colour each is drawn in, in the order a list of kinds shows them.
 */
export const INSPECTION_KINDS: Readonly<
  Record<string, Readonly<IAutoMovieInspectionKindStyle>>
> = {
  edge: { label: "mesh edge", color: INSPECTION_PALETTE.edge },
  "defect/open": {
    label: "open edge",
    color: INSPECTION_PALETTE.defect.open,
  },
  "defect/non-manifold": {
    label: "non-manifold edge",
    color: INSPECTION_PALETTE.defect["non-manifold"],
  },
  "defect/inconsistent": {
    label: "inconsistent edge",
    color: INSPECTION_PALETTE.defect.inconsistent,
  },
  "defect/degenerate": {
    label: "degenerate triangle",
    color: INSPECTION_PALETTE.defect.degenerate,
  },
  "defect/sliver": {
    label: "sliver triangle",
    color: INSPECTION_PALETTE.defect.sliver,
  },
  trail: { label: "trail", color: 0xd2691e },
  "trail/now": { label: "trail at the drawn second", color: 0x1e90ff },
  "trail/route": { label: "Authored route", color: 0x4fc5bb },
  grid: { label: "floor grid line", color: 0x26c6da },
  "grid/axis": { label: "floor grid axis", color: 0x00c853 },
  "grid/origin": { label: "floor grid origin", color: 0x000000 },
};
