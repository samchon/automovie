import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPushPull,
} from "@automovie/interface";

import { LOAD_NEWTONS } from "./LOAD_NEWTONS";
import { LOAD_PRESS } from "./LOAD_PRESS";

/** Lean on a load with both open palms for the seconds given, then let go. */
export function prepareHumanLoadPress(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPushPull.IPress>,
): ReturnType<typeof LOAD_PRESS> {
  const { prop, way, left, right, load, duration }: IAutoMovieMotionHumanPushPull.IPress =
    context.params;
  const handles: readonly IAutoMovieMotionHumanCustody.IHandle[] = [
    { side: "left", site: left ?? "left" },
    { side: "right", site: right ?? "right" },
  ];
  // Both palms arrive together, when the farther one has come.
  const reach: IAutoMovieMotionHumanPhases.Length = {
    type: "longest",
    of: handles.map((
      { side, site }: IAutoMovieMotionHumanCustody.IHandle,
    ): IAutoMovieMotionHumanPhases.Length => ({
      type: "transport",
      reach: {
        type: "effector",
        limb: `${side}Arm`,
        side,
        target: { type: "site", entity: prop, site },
        effector: { type: "hand", side, surface: "palm" },
      },
    })),
  };
  return LOAD_PRESS(context, {
    timing: {
      phases: [
        { name: "approach", length: reach, event: false },
        { name: "press", length: duration, fixed: true },
        { name: "release", length: reach },
      ],
    },
    operands: [
      {
        type: "custodyPush",
        props: {
          carrier: prop,
          handles,
          direction: way,
          resistance: { type: "force", newtons: LOAD_NEWTONS[load ?? "moderate"] },
          contact: "palm",
          // The load stays where it stood as the action was entered.
          path: [{ time: "press", pose: { type: "root", entity: prop } }],
          set: "approach",
          start: "press",
          end: "release",
          release: "release",
        },
      },
    ],
  });
}
