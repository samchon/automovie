import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionTarget,
  IAutoMovieMotionHumanTouchSiteSite,
} from "@automovie/interface";

/**
 * The radius about its site a hand may land within on its region: the first
 * hand's site's own radius (drawn or chosen within), else the region's extent
 * on the body it belongs to (a region is an area,
 * `AutoMovieEngineHumanoidSurfaceRegions`); none for a prop or a point.
 * Parameter context: The action's context.
 * Parameter target: The hand's target.
 * Parameter site: The hand's site, the first hand's only.
 * Returns: Metres, or `undefined`.
 */
export function readHumanTouchRegionDisc(
  context: Pick<IAutoMovieMotionHumanActionContext, DiscContext>,
  target: IAutoMovieMotionTarget,
  site: IAutoMovieMotionHumanTouchSiteSite | undefined,
): number | undefined {
  if (site?.type === "draw") return site.draw;
  if (site?.type === "reach") return site.within;
  if (target.kind === "self")
    return context.body.surfaces.regions[target.region].radius;
  if (target.kind === "person")
    return context.performer(target.subject).body.surfaces.regions[
      target.region
    ].radius;
  return undefined;
}

/**
 * The alternatives of `DiscContext`'s site.
 */
type DiscContext = "body" | "performer";
