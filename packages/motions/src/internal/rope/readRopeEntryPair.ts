import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanObject } from "../../primitives/human/perform/AutoMovieMotionHumanObject";

/** Locate both sides of a rope entry before assigning a leading hand or support. */
export function readRopeEntryPair(
  context: IAutoMovieMotionHumanActionContext,
  part: "Hand" | "Toes" | "UpperArm",
): IAutoMovieResult<Record<AutoMovieHumanSide, IAutoMovieVector3>, IAutoMovieMotionError, null> {
  // The support solver places the grip socket on the line. Its local
  // offset rotates with the wrist, so the wrist height is a different station.
  if (part === "Hand") {
    const { body, entry }: IAutoMovieMotionHumanActionContext = context;
    const bones: IAutoMovieResolvedBones = body.poseResolution.prepareBones([
      body.surfaces.sockets.gripLeft.bone, body.surfaces.sockets.gripRight.bone,
    ]).map(entry.pose);
    return {
      success: true,
      value: {
        left: AutoMovieMotionHumanObject.prepareGrip(body, { side: "left" })(bones).position,
        right: AutoMovieMotionHumanObject.prepareGrip(body, { side: "right" })(bones).position,
      },
    };
  }
  function entered(
    side: AutoMovieHumanSide,
  ): ReturnType<ReturnType<typeof AutoMovieMotionHumanFrame.prepareAt>> {
    return AutoMovieMotionHumanFrame.prepareAt(context, {
      target: { type: "link", link: `${side}${part}` },
    })(0);
  }
  const left: ReturnType<typeof entered> = entered("left");
  const right: ReturnType<typeof entered> = entered("right");
  const warnings: IAutoMovieMotionError[] = [
    ...(left.warnings ?? []),
    ...(right.warnings ?? []),
  ];
  if (!left.success || !right.success) return {
    success: false,
    value: null,
    errors: [...(left.success ? [] : left.errors), ...(right.success ? [] : right.errors)],
    warnings,
  };
  return {
    success: true,
    value: { left: left.value.position, right: right.value.position },
    warnings,
  };
}
