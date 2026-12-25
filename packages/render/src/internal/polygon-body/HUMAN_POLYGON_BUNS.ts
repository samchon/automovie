import type { AutoMovieRenderHumanPolygon } from "../../scene/skeletal/AutoMovieRenderHumanPolygon";

/** The bun of each style, or null for none: drawing conventions, measured on nobody. */
export const HUMAN_POLYGON_BUNS: Readonly<
  Record<
    AutoMovieRenderHumanPolygon.IHair["style"],
    Readonly<AutoMovieRenderHumanPolygon.IBun> | null
  >
> = {
  crop: null,
  bun: { radius: 0.23, rise: 0.37, back: 0.5 },
};
