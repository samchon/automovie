import type { AutoMovieRenderInspectionPalette } from "../../scene/inspection/AutoMovieRenderInspectionPalette";

/**
 * Colours the inspection itself owns, as sRGB hex: the flag every anomaly
 * takes, the kinds it measures on meshes, defects and edges, the surface
 * colours of its two shades and the build-up stage colours.
 */
export const INSPECTION_PALETTE: AutoMovieRenderInspectionPalette.IColors = {
  flagged: 0xff00ff,
  defect: {
    open: 0xff3b30,
    "non-manifold": 0xb14aff,
    inconsistent: 0xffcc00,
    degenerate: 0xffffff,
    sliver: 0xff9500,
  },
  edge: 0x2b3a67,
  clay: 0xbdbdbd,
  front: 0xb0b0b0,
  back: 0x8b1a1a,
  stage: [
    { name: "blue", color: 0x4e79a7 },
    { name: "orange", color: 0xf28e2b },
    { name: "red", color: 0xe15759 },
    { name: "teal", color: 0x76b7b2 },
    { name: "green", color: 0x59a14f },
    { name: "yellow", color: 0xedc948 },
    { name: "purple", color: 0xb07aa1 },
    { name: "pink", color: 0xff9da7 },
    { name: "brown", color: 0x9c755f },
  ],
};
