import type {
  AutoMovieHumanoidRegion,
  AutoMovieHumanSide,
  AutoMovieMotionHumanActionName,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDefenceOutcome,
  IAutoMovieMotionHumanDefend,
  IAutoMovieMotionHumanKick,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPunch,
} from "@automovie/interface";

import { AutoMovieMotionHumanWeapon } from "../../authoring/AutoMovieMotionHumanWeapon";
import { motionPrepared } from "../../compose/internal/motionPrepared";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { StrikingLegGoals } from "./StrikingLegGoals";
import { StrikingSkill } from "./StrikingSkill";
import { StrikingStance } from "./StrikingStance";
import { StrikingTarget } from "./StrikingTarget";
import { defendFootwork } from "./defendFootwork";
import { defendGeometry } from "./defendGeometry";
import { strikingReadBack } from "./strikingReadBack";
import { humanContactSeconds } from "../../compose/internal/humanContactSeconds";
import type { IMotionPreparedValue } from "../../compose/internal/IMotionPreparedValue";

/*
 * A defence against one placed strike: a glove, forearm or shin brought to
 * where the incoming weapon will be, or the head moved off its line.
 *
 * When the defence starts comes from the defence outcome law
 * (`AutoMovieMotionHumanWeapon.defend`): the defender reacts to the strike's launch after a
 * seeded reaction time, earlier by the anticipation lead the strike's
 * preparation allows (its telegraph), and the author may force the outcome (in
 * time, late or fail), which the law realises with plausible timing. Where it
 * goes comes from what the defender sees at that start: the attacker's moving
 * limb (the hand or foot whose velocity points most toward the struck region)
 * and the line from it to the region on the defender's own body. Nothing about
 * contact is decided here: the strike stops on the first surface it meets, so
 * an in-time cover is struck on the glove, a late one is struck through, and a
 * slip that moved the head off the line in time is missed (the strike's
 * tracking cannot follow a move that starts within one correction latency of
 * its contact).
 *
 * Kinds (IBA coaching manual pp. 57 to 67; kickboxing research, defence table):
 *
 * - `cover`: the glove on the attacked side over the attacked head region, palm
 *   toward the incoming line, elbow down (both gloves for a central region).
 * - `parry`: the glove opposite the punching hand meets the fist on the line a
 *   forearm's length ahead of the region and turns it aside.
 * - `elbowBlock`: the elbow on the attacked side dropped over the attacked body
 *   region, the glove kept at the jaw.
 * - `highBlock`: the forearm on the attacked side braced beside the head, the
 *   glove above the temple.
 * - `slip`: the head moved off the line by its own radius, the fist's and a
 *   margin, through the knees and a trunk lean, outside the punching arm.
 * - `roll`: the head dropped under the line by two head radii through bent knees
 *   and a forward lean, then up.
 * - `sway`: the upper body leaned back over the rear foot until the head clears
 *   the line.
 * - `check`: the leg on the attacked side lifted, knee up and out, shin turned
 *   into the kick, the foot dorsiflexed (the toes-up variant).
 *
 * The defence holds until just after the strike's contact and returns to the
 * guard over one hand recovery. The incoming line is observed for the placed
 * plan, after its fixed body geometry and movement timing have been prepared.
 */
export namespace defend {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionName = "defend";

  /*
   * Cancel table: a defence flows into a counter punch or another defence once
   * the strike has passed.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
    punch: [
      {
        window: { start: "contact", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: 0.12,
      },
    ],
    defend: [
      {
        window: { start: "contact", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: 0.12,
      },
    ],
  };

  /*
   * How much of a strike its preparation shows, in [0, 1]: provisional readings
   * of how visible each technique's preparation is, with no located study
   * measuring it per technique. A round kick's chamber shows most (1.0), a push
   * kick or knee 0.8, a rear-hand punch's turn 0.6 and a jab 0.4.
   * Parameter attack: The placed strike.
   * Returns: The telegraph.
   */
  export function telegraph(
    attack: Pick<IAutoMovieMotionHumanPlacedAction, "family" | "params">,
  ): number {
    if (attack.family === "kick")
      return (attack.params as IAutoMovieMotionHumanKick.IParams).technique ===
        "round"
        ? 1
        : 0.8;
    if (attack.family === "punch") {
      const p: IAutoMovieMotionHumanPunch.IParams =
        attack.params as IAutoMovieMotionHumanPunch.IParams;
      return p.technique === "straight" && (p.hand ?? "lead") === "lead"
        ? 0.4
        : 0.6;
    }
    return 0.8;
  }

  /*
   * Plan a defence.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When the answered strike has no contact or shown
   * peak, does not strike this performer at a region, or the forced outcome
   * is one plausible timing cannot meet (`AutoMovieMotionHumanWeapon.defend`).
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDefend.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const p: IAutoMovieMotionHumanDefend.IParams = context.params;
    const attack: IAutoMovieMotionHumanPlacedAction = context.action(p.against);

    // A feint has no contact: the defender bites on the moment the strike it
    // shows would have landed, which is how a defence spent on the feint
    // leaves the real strike open. A strike with no contact is read at its
    // shown peak.
    const shown: number | undefined = attack.motion.events.find(
      (e) => e.name === "shown" || e.name === "chamber",
    )?.ratio;
    const decisive: number | undefined =
      humanContactSeconds(attack.motion) ??
      (shown === undefined ? undefined : shown * attack.motion.end);
    if (decisive === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "against",
        value: p.against,
        reason: `${p.against} has no contact or shown peak to defend against`,
        fix: "defend against the anchor of a strike that lands or is shown",
      });
    const at = (attack.params as IPlanAt).at;
    if (
      at === undefined ||
      at.kind !== "person" ||
      at.subject !== context.subject ||
      at.region === undefined
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "against",
        value: p.against,
        reason: `${p.against} does not strike ${context.subject}`,
        fix: "name the anchor of a strike aimed at this performer",
      });
    const region: AutoMovieHumanoidRegion = at.region;
    const launch: number =
      attack.offset +
      (attack.motion.events.find((e) => e.name === "launch")?.ratio ?? 0) *
        attack.motion.end;
    const hit: number = attack.offset + decisive;
    const movement: number = StrikingSkill.defence(context.skill);
    const decided: IAutoMovieMotionHumanDefenceOutcome.IDecision =
      AutoMovieMotionHumanWeapon.defend(context, {
        attack: { launch, hit, telegraph: telegraph(attack) },
        movement,
        ...(p.outcome === undefined ? {} : { forced: p.outcome }),
      });
    const begin: number = Math.max(0, decided.start - context.offset);
    const contact: number = hit - context.offset;
    const hold: number = Math.max(begin + movement, contact + 0.05);
    const recovery: number =
      StrikingSkill.HAND_RECOVERY * StrikingSkill.recovery(context.skill);
    const end: number = hold + recovery;
    const events: IAutoMovieMotionEvent[] = [
      { name: "read", ratio: begin / end },
      { name: "set", ratio: Math.min(1, (begin + movement) / end) },
      { name: "contact", ratio: Math.min(1, Math.max(0, contact / end)) },
      { name: "recovered", ratio: 1 },
    ];
    const timing: defendGeometry.ITiming = {
      region,
      attack,
      begin,
      movement,
      hold,
      recovery,
      end,
      read: Math.max(context.offset, decided.start),
    };
    const lead: AutoMovieHumanSide = StrikingTarget.lead(context.entry);
    const checking: AutoMovieHumanSide | undefined =
      p.kind === "check" ? defendGeometry.attacked(region, lead) : undefined;
    const support: defendFootwork.ISupport | undefined = defendFootwork(
      context,
      timing,
      checking,
    );
    // Before the read the defender holds the guard without sampling the
    // attacker. The observation looks back in time.
    const contacts: IAutoMovieMotionHumanContactWindow[] =
      defendGeometry.windows(checking, timing, support);
    const waiting: IAutoMovieMotionHumanActionPlan["posture"] = prepareIdle(
      context,
      lead,
      support,
    );
    const observe = defendGeometry.prepare(context, timing, support);
    const shape: IMotionPreparedValue<IAutoMovieMotionHumanActionPlan.Read> =
      motionPrepared(
        observe,
        (): Error => strikingReadBack("defend", context.subject),
      );
    function preparePosture(
      read: IAutoMovieMotionHumanActionPlan.Read,
    ): IAutoMovieMotionHumanActionPlan.Read {
      return (
        t: number,
        projection?: IAutoMovieMotionHumanPosture.Projection,
      ): IAutoMovieMotionHumanPosture => {
        // The last instant of the defence is read by clamping.
        const clamped: number = Math.min(end, Math.max(0, t));
        return clamped < begin
          ? waiting(clamped, projection)
          : read(clamped, projection);
      };
    }
    return {
      end,
      events,
      contacts,
      posture: preparePosture((t, projection) => shape.read()(t, projection)),
      prepare: (): IAutoMovieMotionHumanActionPlan => {
        return {
          end,
          events,
          contacts,
          posture: preparePosture(shape.read()),
        };
      },
    };
  }

  /*
   * Fixed entry-foot and guard demands while waiting; each query still resolves
   * its complete current authored posture.
   */
  function prepareIdle(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDefend.IParams>,
    lead: AutoMovieHumanSide,
    support: defendFootwork.ISupport | undefined,
  ): IAutoMovieMotionHumanActionPlan["posture"] {
    const legs: ReturnType<typeof StrikingLegGoals.prepare> =
      StrikingLegGoals.prepare(
        context.body,
        StrikingTarget.feet(context.entry),
      );
    const guard: ReturnType<typeof StrikingStance.prepareGuard> =
      StrikingStance.prepareGuard(context.body, { lead });
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...entry.joints,
      ...StrikingStance.joints(entry.joints),
    };
    return (
      t: number,
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture => {
      const posture: IAutoMovieMotionHumanPosture = {
        ...entry,
        joints: { ...joints },
        limbs: support?.legs(t) ?? legs(),
      };
      return {
        ...posture,
        limbs: { ...posture.limbs, ...guard(posture, projection) },
      };
    };
  }
}

/*
 * The record of `IPlanAt`'s site.
 */
type IPlanAt = {
  at?: IPlanAtAt;
};

/*
 * The record of `IPlanAtAt`'s site.
 */
type IPlanAtAt = {
  kind: string;
  subject?: string;
  region?: AutoMovieHumanoidRegion;
};
