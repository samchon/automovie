import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { frameHumanSurface } from "../../authoring/internal/frameHumanSurface";

/**
 * Admit the share and place the point from the centre's +X toward its +Z.
 * Use the explicit radius, then the circular opening radius or half the contact diameter.
 */
export function readRingFrameTargetOffset(
  context: Pick<IAutoMovieMotionHumanActionContext, "prop">,
  target: Extract<IAutoMovieMotionFrameTarget, { type: "ring" }>,
): IAutoMovieMotionFrameTargetOffset {
  const angle = 2 * Math.PI * AutoMovieMotionHumanRefusal.Bound.within(
    "target.share", target.share, 0, 1,
  );
  const centre = target.of;
  const site: IAutoMovieAffordance | undefined =
    target.radius === undefined && centre.type === "site" && centre.entity !== undefined
      ? context.prop(centre.entity).prop.affordances?.find(
          (site) => site.id === centre.site,
        )
      : undefined;
  const size: number | undefined =
    site?.kind === "circular-aperture" ? site.radius : undefined;
  const radius: number = AutoMovieMotionHumanRefusal.Bound.above(
    "target.radius",
    target.radius ?? size ?? (site?.aperture ?? 0) / 2,
    0,
    "m",
  );
  const x = Math.cos(angle);
  const z = Math.sin(angle);
  return {
    type: "offset",
    of: centre,
    transform: frameHumanSurface(
      { x: radius * x, y: 0, z: radius * z },
      { x, y: 0, z },
      { x: -z, y: 0, z: x },
    ),
  };
}
