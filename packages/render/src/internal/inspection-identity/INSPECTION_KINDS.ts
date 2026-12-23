import type { IInspectionKind } from "./IInspectionKind";
import { INSPECTION_PALETTE } from "./INSPECTION_PALETTE";

/**
 * The mark kinds the inspection itself produces, with the legend label and
 * colour each is drawn in and what it needs, in the order a list of kinds shows
 * them.
 */
export const INSPECTION_KINDS: Readonly<
  Record<string, IInspectionKind>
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
    request: "sliver",
  },
  trail: { label: "trail", color: 0xd2691e, request: "trail" },
  "trail/now": {
    label: "trail at the drawn second",
    color: 0x1e90ff,
    request: "trail",
  },
  "trail/route": {
    label: "Authored route",
    color: 0x4fc5bb,
    request: "trail",
    subject: "inspectMotionTrail",
  },
  grid: { label: "floor grid line", color: 0x26c6da, request: "grid" },
  "grid/axis": { label: "floor grid axis", color: 0x00c853, request: "grid" },
  "grid/origin": { label: "floor grid origin", color: 0x000000, request: "grid" },
};
