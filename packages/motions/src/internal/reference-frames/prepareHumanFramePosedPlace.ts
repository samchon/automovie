import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IEntityBinding } from "./IEntityBinding";
import type { IEntityReader } from "./IEntityReader";
import type { IEntityStage } from "./IEntityStage";
import { prepareHumanFramePosture } from "./prepareHumanFramePosture";
import { readWorldFrameTarget } from "./readWorldFrameTarget";

/** Read the displayed posture on the action clock before deriving its frame. */
export function prepareHumanFramePosedPlace(
  context: IAutoMovieMotionHumanActionContext,
  frame: (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform,
): IEntityStage {
  const offset: number = context.offset;
  return (binding: IEntityBinding): IEntityReader => {
    const read = prepareHumanFramePosture(context, binding.before);
    return readWorldFrameTarget((film, input) =>
      frame(read(film - offset, input)),
    );
  };
}
