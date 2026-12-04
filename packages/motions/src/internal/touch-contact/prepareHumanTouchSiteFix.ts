import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieVector3,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanTouchSiteSite,
  IAutoMovieMotionHumanTouchSite,
} from "@automovie/interface";
import { drawHumanVariationDisc } from "../seeded-variation/drawHumanVariationDisc";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Lay a vector into the surface whose normal is given.
 */
function lay(v: IAutoMovieVector3, n: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineVector3.subtract(
    v,
    AutoMovieEngineVector3.scale(n, AutoMovieEngineVector3.dot(v, n)),
  );
}

/*
 * The surface's world-up and its right, laid into the surface of the normal.
 */
function layAxes(n: IAutoMovieVector3): {
  up: IAutoMovieVector3;
  out: IAutoMovieVector3;
} {
  const raised: IAutoMovieVector3 = lay({ x: 0, y: 1, z: 0 }, n);
  const up: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.length(raised) > 1e-6
      ? raised
      : lay({ x: 0, y: 0, z: 1 }, n),
  );
  return { up, out: AutoMovieEngineVector3.cross(up, n) };
}

/**
 * Where on a region a touch lands: a region is a patch of skin, not one point,
 * so a touch names a place on it. The place is stated by the author, drawn by
 * the seed, or chosen by a rule; on a prop's contact that has a length, it is a
 * share along that length (`along`, `prepareSpan`).
 *
 * A place is an offset in the region's own surface: `up` along the surface
 * toward the head (the world's up laid into the surface) and `out` to the right
 * of someone facing the surface. On a level surface, where the world's up has
 * no direction in it, `up` is the world's forward.
 */
/**
 * Fix a site for one plan.
 * Parameter context: The action's context, whose `site` series a drawn place
 * is read from.
 * Parameter site: The site.
 * Returns: A function that moves a region's frame to the site, given the
 * touching arm's shoulder in the world; the normal is kept.
 * When a radius is negative.
 */
export function prepareHumanTouchSiteFix(
  context: Pick<IAutoMovieMotionHumanActionContext, "series">,
  site: IAutoMovieMotionHumanTouchSiteSite,
): (
  frame: IAutoMovieMotionHumanTouchSite.IFrame,
  shoulder: IAutoMovieVector3,
) => IAutoMovieMotionHumanTouchSite.IFrame {
  const place = (
    frame: IAutoMovieMotionHumanTouchSite.IFrame,
    offset: IAutoMovieVector3,
  ): IAutoMovieMotionHumanTouchSite.IFrame => ({
    point: AutoMovieEngineVector3.add(frame.point, offset),
    normal: frame.normal,
  });
  if (site.type === "along")
    return (frame: IAutoMovieMotionHumanTouchSite.IFrame) =>
      place(frame, { x: 0, y: 0, z: 0 });
  if (site.type === "reach") {
    AutoMovieMotionHumanRefusal.Bound.least(
      "site.within",
      site.within,
      0,
      "m",
    );
    return (
      frame: IAutoMovieMotionHumanTouchSite.IFrame,
      shoulder: IAutoMovieVector3,
    ): IAutoMovieMotionHumanTouchSite.IFrame => {
      const toward: IAutoMovieVector3 = lay(
        AutoMovieEngineVector3.subtract(shoulder, frame.point),
        frame.normal,
      );
      const length: number = AutoMovieEngineVector3.length(toward);
      return place(
        frame,
        AutoMovieEngineVector3.scale(
          toward,
          length > site.within ? site.within / length : 1,
        ),
      );
    };
  }
  if (site.type === "draw") {
    AutoMovieMotionHumanRefusal.Bound.least("site.draw", site.draw, 0, "m");
    const polar: readonly [number, number] = drawHumanVariationDisc(
      context.series("site"),
      site.draw,
    );
    return (frame: IAutoMovieMotionHumanTouchSite.IFrame) => {
      const { up, out } = layAxes(frame.normal);
      return place(
        frame,
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(up, polar[0]),
          AutoMovieEngineVector3.scale(out, polar[1]),
        ),
      );
    };
  }
  return (frame: IAutoMovieMotionHumanTouchSite.IFrame) => {
    const { up, out } = layAxes(frame.normal);
    return place(
      frame,
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(up, site.up ?? 0),
        AutoMovieEngineVector3.scale(out, site.out ?? 0),
      ),
    );
  };
}
