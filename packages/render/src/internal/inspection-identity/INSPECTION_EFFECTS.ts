import type { IAutoMovieInspectionRequest } from "@automovie/interface";

import { AutoMovieRenderInspectionEffect } from "../../scene/inspection/AutoMovieRenderInspectionEffect";

/**
 * What each member of an inspection request can change in a picture, as bits of
 * `AutoMovieRenderInspectionEffect`, zero for a value that changes nothing.
 *
 * The pass and its settings are zero, since the pass states its own effects. A
 * member that only shapes another, such as the width of the marks, is zero too.
 * The type asks for every member, so a new one cannot be left out.
 */
export const INSPECTION_EFFECTS: {
  readonly [Key in InspectionMember]: (
    value: IAutoMovieInspectionRequest[Key],
  ) => number;
} = {
  parts: (patterns) =>
    some(patterns, AutoMovieRenderInspectionEffect.VISIBILITY),
  hide: (patterns) => some(patterns, AutoMovieRenderInspectionEffect.VISIBILITY),
  shade: () => 0,
  settings: () => 0,
  surface: (drawn) => (drawn ? 0 : AutoMovieRenderInspectionEffect.VISIBILITY),
  marks: (patterns) => some(patterns, AutoMovieRenderInspectionEffect.ADDED),
  sliver: () => 0,
  section: (cut) => cut === null ? 0 : AutoMovieRenderInspectionEffect.GEOMETRY,
  layers: (patterns) => some(patterns, AutoMovieRenderInspectionEffect.ADDED),
  xray: () => 0,
  stroke: () => 0,
  label: (patterns) => some(patterns, AutoMovieRenderInspectionEffect.SCREEN),
  color: (pairs) => some(pairs, AutoMovieRenderInspectionEffect.MATERIAL),
  trail: (patterns) => some(patterns, AutoMovieRenderInspectionEffect.ADDED),
  reach: () => 0,
  ticks: () => 0,
  grid: () => 0,
  underlay: (image) =>
    image === null ? 0 : AutoMovieRenderInspectionEffect.ADDED,
  pick: () => 0,
  collisions: () => 0,
};

/** A member of a request, also one that a request may leave out. */
type InspectionMember = keyof IAutoMovieInspectionRequest;

/** The effect of a list that asks for something, and none of an empty one. */
function some(list: readonly unknown[], effect: number): number {
  return list.length === 0 ? 0 : effect;
}
