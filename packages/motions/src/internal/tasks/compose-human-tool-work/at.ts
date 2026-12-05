import type { IAutoMovieMotionHumanSeated } from "@automovie/interface";
import type { AutoMovieMotionHumanChainCore } from "../../../chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanEveryday } from "../../../everyday/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../handling/AutoMovieMotionHumanHandling";
import { useTool } from "../../tool-use/useTool";

import type { Base as ComposeHumanToolWorkBase } from "./Base";
import type { IWork as IComposeHumanToolWorkWork } from "./IWork";
import { required as composeHumanToolWorkRequired } from "./required";

/*
 * One-handed tool work from a working base composed from shipped actions :
 * kneeling or crouching at floor level, seated at a bench, or standing. The
 * base is taken first, then `useTool` cycles from it, so the base, the pickup
 * and the tool are fitted, refused and checked as those actions are. The tool
 * is taken up once the base has settled, since a kneeling or seated body rests
 * its free hands as it goes down.
 *
 * The work point's height chooses the base when the author names none: below
 * `FLOOR_REACH` of the stature the performer kneels on one knee, up to
 * `CROUCH_REACH` it crouches, and above it stands (provisional bands between
 * the standing work heights `useTool` already reaches and the floor).
 */

/**
 * Take the base, then work the tool from it.
 * Parameter chain: The performer's chain; the tool lies within reach of the base.
 * Parameter base: The working base.
 * Parameter work: The tool work.
 * Parameter seat: The seat for a seated base.
 * Returns: The chain with the base and the work appended.
 * When a seated base names no seat.
 */
export function at<Chain extends AutoMovieMotionHumanChainCore>(
  chain: Chain,
  base: ComposeHumanToolWorkBase,
  work: IComposeHumanToolWorkWork,
  seat?: IAutoMovieMotionHumanSeated.ISeat,
): Chain {
  const based: Chain =
    base === "kneel"
      ? chain.play({
          name: "kneel",
          template: AutoMovieMotionHumanEveryday.kneel,
          params: {
            kind: "one",
            hold: 0,
            rise: false,
            ...(work.knee === undefined ? {} : { at: work.knee }),
          },
        })
      : base === "crouch"
        ? chain.play({
            name: "crouch",
            template: AutoMovieMotionHumanEveryday.crouch,
            params: { depth: "full", hold: 0 },
          })
        : base === "seated"
          ? chain.play({
              name: "sit",
              template: AutoMovieMotionHumanEveryday.sit,
              params: { seat: composeHumanToolWorkRequired(seat) },
            })
          : chain;
  // The base comes first and the tool is taken up from it: a kneeling or
  // seated body settles its free hands before the working hand closes.
  return based
    .play({
      name: "pickUp",
      template: AutoMovieMotionHumanHandling.pickUp,
      params: {
        prop: work.prop,
        handle: work.handle,
        hand: work.hand ?? "right",
      },
    })
    .play({
      name: "useTool",
      template: useTool,
      params: {
        tool: work.tool,
        prop: work.prop,
        on: work.on,
        ...(work.hand === undefined ? {} : { hand: work.hand }),
        ...(work.cycles === undefined ? {} : { count: work.cycles }),
      },
    });
}
