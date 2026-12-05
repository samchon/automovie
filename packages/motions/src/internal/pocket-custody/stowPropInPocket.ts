import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import type { PocketSite } from "./PocketSite";
import { readPocketMount } from "./readPocketMount";

/**
 * A prop that starts stowed in a performer's pocket.
 * Parameter prop: The placed prop.
 * Parameter subject: The performer.
 * Parameter body: The performer's body.
 * Parameter site: The pocket.
 * Returns: The prop, worn at the pocket from the film's start.
 */
export function stowPropInPocket(
  prop: IAutoMovieMotionHumanProp,
  subject: string,
  body: IAutoMovieMotionHumanBody,
  site: PocketSite,
): IAutoMovieMotionHumanProp {
  return { ...prop, worn: { subject, ...readPocketMount(body, site) } };
}
