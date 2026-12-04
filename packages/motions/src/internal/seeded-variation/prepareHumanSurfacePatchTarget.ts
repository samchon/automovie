import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSurfacePatch,
} from "@automovie/interface";

import { drawHumanVariationDisc } from "./drawHumanVariationDisc";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Bind a seeded surface-patch offset while leaving its frame live. */
export function prepareHumanSurfacePatchTarget(
  context: Pick<IAutoMovieMotionHumanActionContext, "series">,
  props: IAutoMovieMotionHumanFrame.ISurfacePatch,
): IAutoMovieMotionFrameTarget {
  const { of, placement } = props;
  function offset(
    coordinates: IAutoMovieMotionFrameTargetSurfacePatch.IOffset,
  ): IAutoMovieMotionFrameTarget {
    return coordinates.up === 0 && coordinates.out === 0 && "type" in of
      ? of
      : { type: "surfacePatch", of, placement: coordinates };
  }
  if (placement.type === "offset") return offset(placement);
  const radius: number = AutoMovieMotionHumanRefusal.Bound.least(
    props.axis ?? "placement.radius",
    placement.radius,
    0,
    "m",
  );
  if (placement.type === "nearest")
    return radius === 0
      ? offset({ type: "offset", up: 0, out: 0 })
      : { type: "surfacePatch", of, placement };
  const [up, out]: readonly [number, number] = drawHumanVariationDisc(
    context.series(placement.series),
    radius,
  );
  return offset({ type: "offset", up, out });
}
