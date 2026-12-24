import type { AutoMovieRenderInspectionPalette } from "../../scene/inspection/AutoMovieRenderInspectionPalette";
import { nameStageColor } from "./nameStageColor";

/**
 * Colours the inspection itself owns, as sRGB hex: the flag every anomaly
 * takes, the kinds it measures on meshes, defects and edges, the surface
 * colours of its two shades and the colour of a build-up stage.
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
  stage: nameStageColor,
};
