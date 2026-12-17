import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartTogether,
  IAutoMovieMotionHumanPushPull,
} from "@automovie/interface";

import { LOAD_NEWTONS } from "./LOAD_NEWTONS";
import { LOAD_TRAVEL } from "./LOAD_TRAVEL";
import type { LoadTravelPhase } from "./LoadTravelPhase";

/** Walk to the destination while both hands push, pull or drag the load there. */
export function prepareHumanLoadTravel(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPushPull.ITravel>,
): ReturnType<typeof LOAD_TRAVEL> {
  const { prop, way, to, left, right, load }: IAutoMovieMotionHumanPushPull.ITravel =
    context.params;
  // One problem, since the load's resistance sets the walk's pace.
  const haul: IAutoMovieMotionHumanPartTogether<LoadTravelPhase | "start" | "end"> = {
    type: "together",
    parts: [
      {
        type: "stepLocomote",
        props: {
          mode: "walk",
          path: [to],
          armSwing: 0,
          ...(way === "pull" ? { facing: { type: "root", entity: prop } as const } : {}),
          start: "roll",
          end: "release",
        },
      },
      {
        type: "custodyPush",
        props: {
          carrier: prop,
          handles: [
            { side: "left", site: left ?? "left" },
            { side: "right", site: right ?? "right" },
          ],
          direction: way,
          resistance: { type: "force", newtons: LOAD_NEWTONS[load ?? "moderate"] },
          start: "roll",
          end: "release",
          release: "release",
        },
      },
    ],
  };
  return LOAD_TRAVEL(context, {
    timing: {
      phases: [
        {
          name: "roll",
          length: { type: "operation", operation: haul },
          fixed: true,
        },
        { name: "release", length: 0 },
      ],
    },
    operands: [haul],
  });
}
