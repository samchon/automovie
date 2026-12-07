import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * A site's affordance aperture, metres.
 */
export function aperture(
  context: IAutoMovieMotionHumanActionContext,
  site: IAutoMovieMotionFrameTargetSite,
): number {
  const found: IAutoMovieAffordance | undefined =
    site.entity === undefined
      ? undefined
      : context
          .prop(site.entity)
          .prop.affordances?.find(
            (a: IAutoMovieAffordance): boolean => a.id === site.site,
          );
  if (found?.aperture === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "path.radius.site",
      value: `${site.entity ?? context.subject}.${site.site}`,
      reason: "the circle's radius is read from the site's aperture, and the site states none",
      fix: "give the circle's radius in metres",
    });
  return found.aperture;
}
