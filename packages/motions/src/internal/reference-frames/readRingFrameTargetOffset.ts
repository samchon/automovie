import type {
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
} from "@automovie/interface";

import { frameHumanSurface } from "./frameHumanSurface";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";

/**
 * Admit the share and place the point from the centre's +X toward its +Z.
 * Use the explicit radius, then the circular opening radius or half the contact diameter.
 */
export function readRingFrameTargetOffset(
  context: Pick<IAutoMovieMotionHumanActionContext, "prop">,
  target: Extract<IAutoMovieMotionFrameTarget, { type: "ring" }>,
): IAutoMovieResult<IAutoMovieMotionFrameTargetOffset, IAutoMovieMotionError, null> {
  const share: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "target.share", target.share, { kind: "range", minimum: 0, maximum: 1, unit: "" },
  );
  if (!share.success) return share;
  const angle: number = 2 * Math.PI * share.value;
  const centre = target.of;
  const site: IAutoMovieAffordance | undefined =
    target.radius === undefined && centre.type === "site" && centre.entity !== undefined
      ? context.prop(centre.entity).prop.affordances?.find(
          (site) => site.id === centre.site,
        )
      : undefined;
  const size: number | undefined =
    site?.kind === "circular-aperture" ? site.radius : undefined;
  const radius: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "target.radius",
    target.radius ?? size ?? (site?.aperture ?? 0) / 2,
    { kind: "range", minimum: 0, maximum: null, unit: "m", open: "minimum" },
  );
  if (!radius.success) return radius;
  const x: number = Math.cos(angle);
  const z: number = Math.sin(angle);
  return {
    success: true,
    value: {
      type: "offset",
      of: centre,
      transform: frameHumanSurface(
        { x: radius.value * x, y: 0, z: radius.value * z },
        { x, y: 0, z },
        { x: -z, y: 0, z: x },
      ),
    },
  };
}
