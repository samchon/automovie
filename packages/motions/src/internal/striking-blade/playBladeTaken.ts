import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSwordParry,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { actWithHand } from "../guard-pose/actWithHand";
import { byAgainst } from "../layered-action/byAgainst";
import type { ILayeredAction } from "../layered-action/ILayeredAction";
import { performLayered } from "../layered-action/performLayered";
import { bladeHand } from "./bladeHand";
import { bladePoint } from "./bladePoint";
import { readBladeCuts } from "./readBladeCuts";

type Instant = "stroke" | "start" | "end";

/** Keep the stopped blade on the parry that took it until an action ends. */
export function playBladeTaken(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSwordParry.ITaken>,
): ReturnType<typeof performLayered> {
  const p: IAutoMovieMotionHumanSwordParry.ITaken = context.params;
  return performLayered<Instant>(
    context,
    byAgainst({ type: "wields", against: p.against }, (wields) => taken(p, wields)),
  );
}

/** Hold the foible on the parry's forte, or only wait when it wields no blade. */
function taken(
  p: IAutoMovieMotionHumanSwordParry.ITaken,
  wields: boolean,
): ILayeredAction<Instant> {
  return {
    family: "swordTaken",
    decisive: "stroke",
    interrupts: readBladeCuts("stroke"),
    timing: {
      phases: [
        {
          name: "stroke",
          length: { type: "until", against: p.until ?? p.against, event: "end" },
          fixed: true,
        },
      ],
    },
    limbs: wields
      ? [
          actWithHand(bladeHand(p), (side: AutoMovieHumanSide) => AutoMovieMotionHumanReach.arm({
            side,
            stages: [
              {
                type: "goal",
                goal: {
                  effector: bladePoint(p, 5 / 6, side),
                  target: { type: "against", against: p.against, part: "wielded", share: 1 / 6 },
                  track: "live",
                },
                start: "stroke",
                end: "end",
              },
            ],
            start: "start",
          })),
        ]
      : [],
  };
}
