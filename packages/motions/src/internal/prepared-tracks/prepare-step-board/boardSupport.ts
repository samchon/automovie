import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import type { Support } from "./Support";
import { siteRefusal } from "./siteRefusal";

/** Bind the material support address carried by a landing target. */
export function boardSupport(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
  side: AutoMovieHumanSide,
): Support {
  if (target.type === "world")
    return { kind: "ground", height: target.transform.position.y };
  if (target.type === "offset") {
    const support: Support = boardSupport(context, target.of, side);
    if (support.kind !== "prop" || target.axes !== "world") return support;
  }
  if (target.type === "root" || target.type === "site") {
    const subject: string | undefined = target.entity;
    if (subject !== undefined && subject !== context.subject) {
      context.prop(subject);
      return {
        kind: "prop",
        subject,
        ...(target.type === "site" ? { point: target.site } : {}),
      };
    }
  }
  throw siteRefusal("onto", side);
}
