import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSwordParry,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { actWithHand } from "../guard-pose/actWithHand";
import { performLayered } from "../layered-action/performLayered";
import { bladeHand } from "./bladeHand";
import { bladePoint } from "./bladePoint";
import { readBladeCuts } from "./readBladeCuts";

/** Keep the stopped blade on the parry that took it until an action ends. */
export function playBladeTaken(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSwordParry.ITaken>,
): ReturnType<typeof performLayered> {
  const p: IAutoMovieMotionHumanSwordParry.ITaken = context.params;
  const parry: ReturnType<typeof context.action> = context.action(p.against);
  if (!parry.success) return parry;
  const { blade, tip }: IAutoMovieMotionHumanSwordParry.IParry =
    parry.value.params;
  return performLayered<"stroke" | "start" | "end">(context, {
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
    limbs:
      blade === undefined
        ? []
        : [
            actWithHand(bladeHand(p), (side: AutoMovieHumanSide) => AutoMovieMotionHumanReach.arm({
              side,
              stages: [
                {
                  type: "goal",
                  goal: {
                    effector: bladePoint(p, 5 / 6, side),
                    target: {
                      type: "between",
                      a: { type: "site", entity: blade, site: "grip" },
                      b: { type: "site", entity: blade, site: tip ?? "point" },
                      share: 1 / 6,
                      axes: "root",
                    },
                    track: "live",
                  },
                  start: "stroke",
                  end: "end",
                },
              ],
              start: "start",
            })),
          ],
  });
}
