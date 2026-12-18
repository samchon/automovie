import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanRelease,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

import { LET_GO } from "./LET_GO";
import { actWithSide } from "./actWithSide";

/** Open the hand on what it holds, and loose what its launcher held back. */
export function prepareHumanLetGo(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRelease.IParams>,
): ReturnType<typeof LET_GO> {
  const { hand, prop, launch }: IAutoMovieMotionHumanRelease.IParams = context.params;
  const side: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule =
    hand ?? { type: "dominant", limb: "hand" };
  return LET_GO(context, {
    groups: [[
      ...(prop === undefined && launch !== undefined
        ? []
        : [
            actWithSide(side, (acting) => ({
              type: "custodyLaunch",
              props: {
                ...(prop === undefined ? {} : { prop }),
                sides: [acting],
                time: "open",
                aim: { type: "inherit" },
              },
            })),
          ]),
      ...(launch === undefined
        ? []
        : [
            actWithSide(side, (acting) => ({
              type: "custodyLoose",
              props: {
                prop: launch.prop,
                side: acting,
                time: "open",
                line: { type: "own", from: launch.from, to: launch.to },
                speed: launch.speed,
              },
            })),
          ]),
    ]],
  });
}
