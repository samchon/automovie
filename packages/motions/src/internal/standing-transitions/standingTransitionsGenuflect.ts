import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRitual,
} from "@automovie/interface";

import { everydayKneel } from "../everyday/everydayKneel";

/**
 * `AutoMovieMotionHumanRitual.genuflect`: the kneel's half kneel on the right
 * knee, landed under the right hip level with the left heel, held no time and
 * risen from.
 *
 * @param context The occurrence and its manner.
 * @returns The prepared kneel and rise.
 */
export function standingTransitionsGenuflect(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRitual.IGenuflect>,
): IAutoMovieMotionHumanPrepared {
  const { hipHalfWidth, heel } = context.body.measure;
  return everydayKneel({
    ...context,
    params: {
      ...(context.params.manner === undefined
        ? {}
        : { manner: context.params.manner }),
      kind: "one",
      knee: "right",
      hold: 0,
      rise: true,
      at: {
        kind: "point",
        frame: "performer",
        at: { x: -hipHalfWidth, y: 0, z: -heel },
      },
    },
  });
}
