import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPickUp,
  IAutoMovieMotionHumanScene,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import type { AutoMovieMotionHumanChainCore } from "../../chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanEveryday } from "../../everyday/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanStrike } from "../../striking/AutoMovieMotionHumanStrike";
import { STRIKING_DISCIPLINE } from "../../striking/internal/STRIKING_DISCIPLINE";
import { step } from "../../striking/internal/step";

/*
 * Authored incomplete attempts. The outcome is the author's: a seed varies
 * free timing and posture but never chooses a retarget, a miss or a stumble.
 */
export namespace sceneAttempt {
  /*
   * A reach whose target changes during the approach (Soechting and
   * Lacquaniti 1983; early and late corrections in PMC3435384). The first
   * pickup is cut at `change`, before its grip closes, so it plays no grip,
   * hold or lift and leaves its prop on the support it rests on; the
   * corrected pickup enters from the displayed arm and takes the second prop.
   * Parameter chain: The actor's chain, the hand free.
   * Parameter reach: Both targets, the change share and the hand.
   * Returns: The chain ending in the corrected pickup.
   * When the change share is not strictly inside the first reach.
   */
  export function retarget<Chain extends AutoMovieMotionHumanChainCore>(
    chain: Chain,
    reach: IAutoMovieMotionHumanScene.IRetarget,
  ): Chain {
    if (reach.change <= 0 || reach.change >= 1)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "change",
        value: reach.change,
        feasible: { kind: "range", minimum: 0, maximum: 1, unit: "" },
        reason:
          "the target changes during the first reach, after it starts and before it ends",
        fix: "give a share strictly between 0 and 1, before the first reach's grip closes",
      });
    const hand: AutoMovieHumanSide = reach.hand ?? "right";
    return chain
      .play({
        name: "pickUp",
        template: AutoMovieMotionHumanHandling.pickUp,
        params: pickup(reach.first, hand),
      })
      .until({ type: "share", ratio: reach.change })
      .play({
        name: "pickUp",
        template: AutoMovieMotionHumanHandling.pickUp,
        params: pickup(reach.second, hand),
      });
  }

  /*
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
        template: step.plan,
        params: { direction: swing.carry ?? "left", steps: 1 },
      });
    return swung.play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: swing.settle },
    });
  }
}

function pickup(
  target: IAutoMovieMotionHumanScene.IReachTarget,
  hand: AutoMovieHumanSide,
): IAutoMovieMotionHumanPickUp.IParams {
  return {
    prop: target.prop,
    handle: target.handle,
    hand,
    ...(target.lift === undefined ? {} : { lift: target.lift }),
  };
}
