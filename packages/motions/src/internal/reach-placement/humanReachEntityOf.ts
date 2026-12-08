import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { readHumanPersonSite } from "../reference-frames/readHumanPersonSite";
import { HUMAN_REACH_BODY_PLACES } from "./HUMAN_REACH_BODY_PLACES";

/**
 * The entity a target names through any offsets, the acting performer for
 * its own root, link, site or segment, the subject of a person centre, or
 * none for a world frame, a place, a surface or a held prop.
 */
export function humanReachEntityOf(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
): string | undefined {
  if (target.type === "offset") return humanReachEntityOf(context, target.of);
  if (target.type === "surfacePatch")
    return "kind" in target.of
      ? target.of.kind === "person"
        ? humanReachEntityOf(context, readHumanPersonSite(target.of))
        : undefined
      : humanReachEntityOf(context, target.of);
  if (
    target.type === "site" ||
    target.type === "root" ||
    target.type === "link" ||
    target.type === "segment"
  )
    return target.entity ?? context.subject;
  // A place on the performer's own body is read on its posture so far, so it
  // rides that body as a site does.
  if (target.type === "place" && HUMAN_REACH_BODY_PLACES.includes(target.name))
    return context.subject;
  return undefined;
}
