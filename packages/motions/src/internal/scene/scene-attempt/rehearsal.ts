import type { IAutoMovieMotionHumanScene, IAutoMovieMotionTarget } from "@automovie/interface";
import type { AutoMovieMotionHumanChainCore } from "../../../chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanEveryday } from "../../../everyday/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanStrike } from "../../../striking/AutoMovieMotionHumanStrike";
import { STRIKING_DISCIPLINE } from "../../striking-actions/STRIKING_DISCIPLINE";

/**
 * An empty-stage rehearsal swing at the same cue and no-contact outcome in
 * two acting choices. The novice throws a wide hook whose follow-through
 * carries the body into one late stumble step before it settles; the
 * composed performer throws a straight swing and settles in place. Both
 * finish toward an empty point in the air, so no contact event is planned.
 * Parameter chain: The actor's chain, standing in a guard-free stance.
 * Parameter swing: The style, air point, hand, carry side, cue and settle.
 * Returns: The chain ending in the settled stand.
 */
export function rehearsal<Chain extends AutoMovieMotionHumanChainCore>(
  chain: Chain,
  swing: IAutoMovieMotionHumanScene.IRehearsalSwing,
): Chain {
  const at: IAutoMovieMotionTarget = {
    kind: "point",
    at: swing.air,
    frame: "world",
  };
  let swung: Chain = chain.play({
    name: "punch",
    template: AutoMovieMotionHumanStrike.punch,
    params: {
      technique: swing.style === "novice" ? "hook" : "straight",
      hand: swing.hand ?? "rear",
      at,
    },
    discipline: STRIKING_DISCIPLINE,
  });
  if (swing.cue !== undefined)
    swung = swung.sync({
      of: swing.cue.of,
      ...(swing.cue.event === undefined ? {} : { event: swing.cue.event }),
      ...(swing.cue.offset === undefined ? {} : { offset: swing.cue.offset }),
    });
  if (swing.style === "novice")
    swung = swung.play({
      name: "step",
      template: AutoMovieMotionHumanStrike.step,
      params: { direction: swing.carry ?? "left", steps: 1 },
    });
  return swung.play({
    name: "stand",
    template: AutoMovieMotionHumanEveryday.stand,
    params: { hold: swing.settle },
  });
}
