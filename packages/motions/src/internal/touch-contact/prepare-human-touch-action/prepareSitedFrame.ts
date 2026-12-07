import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSurfacePatch,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanTouch,
  IAutoMovieMotionHumanTouchSiteSite,
  IAutoMovieMotionTargetProp,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../../authoring/AutoMovieMotionHumanFrame";
import { IDENTITY } from "../../reference-frames/IDENTITY";
import { readHumanTouchPropTarget } from "../readHumanTouchPropTarget";

/**
 * The first goal, with a hand-dependent site chosen on that hand's shoulder.
 */
export function prepareSitedFrame(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams>,
  placement: IAutoMovieMotionHumanTouchSiteSite | undefined,
): (side: AutoMovieHumanSide) => IAutoMovieMotionFrameTarget {
  const { target } = context.params;
  if (
    placement === undefined ||
    (placement.type === "offset" &&
      (placement.up ?? 0) === 0 &&
      (placement.out ?? 0) === 0)
  ) {
    const frame: IAutoMovieMotionFrameTarget = AutoMovieMotionHumanFrame.relativePoint(
      context,
      target,
    );
    return () => frame;
  }
  if (placement.type === "along") {
    const prop: IAutoMovieMotionTargetProp = readHumanTouchPropTarget(target);
    const distance: number = AutoMovieMotionHumanFrame.affordanceDistance(
      context,
      prop.subject,
      prop.point,
      placement.along,
    );
    const placed: IAutoMovieMotionFrameTarget = {
      type: "offset",
      of: AutoMovieMotionHumanFrame.relativePoint(context, target),
      transform: {
        position: { x: distance, y: 0, z: 0 },
        rotation: IDENTITY,
      },
    };
    return () => placed;
  }
  const of: IAutoMovieMotionFrameTargetSurfacePatch.IHumanCentre =
    target.kind === "point" || target.kind === "none"
      ? target
      : AutoMovieMotionHumanFrame.relativePoint(context, target);
  if (placement.type === "reach")
    return (side: AutoMovieHumanSide): IAutoMovieMotionFrameTarget =>
      AutoMovieMotionHumanFrame.surfacePatch(context, {
        of,
        placement: {
          type: "nearest",
          radius: placement.within,
          toward: { type: "link", link: `${side}UpperArm` },
        },
        axis: "site.within",
      });
  const placed: IAutoMovieMotionFrameTarget =
    AutoMovieMotionHumanFrame.surfacePatch(context, {
      of,
      placement:
        placement.type === "draw"
          ? { type: "draw", radius: placement.draw, series: "site" }
          : { type: "offset", up: placement.up ?? 0, out: placement.out ?? 0 },
      axis: "site.draw",
    });
  return () => placed;
}
