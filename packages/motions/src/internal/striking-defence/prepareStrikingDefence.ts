import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDefenceOutcome,
  IAutoMovieMotionHumanDefend,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { AutoMovieMotionHumanWeapon } from "../../authoring/AutoMovieMotionHumanWeapon";
import type { IMotionPreparedValue } from "../../compose/internal/IMotionPreparedValue";
import { humanContactSeconds } from "../../compose/internal/humanContactSeconds";
import { motionPrepared } from "../../compose/internal/motionPrepared";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareStrikingLegGoals } from "../striking-legs/prepareStrikingLegGoals";
import { STRIKING_SKILL_TIMING } from "../striking-timing/STRIKING_SKILL_TIMING";
import { readStrikingDefenceDuration } from "../striking-timing/readStrikingDefenceDuration";
import { readStrikingRecoveryFactor } from "../striking-timing/readStrikingRecoveryFactor";
import { prepareStrikingStanceGuard } from "../striking-guard/prepareStrikingStanceGuard";
import { readStrikingStanceJoints } from "../striking-guard/readStrikingStanceJoints";
import { readStrikingEntryFeet } from "../striking-target/readStrikingEntryFeet";
import { readStrikingEntryLead } from "../striking-target/readStrikingEntryLead";
import { strikingReadBack } from "../striking-actions/strikingReadBack";
import type { IStrikingDefenceTiming } from "./IStrikingDefenceTiming";
import type { IStrikingDefenceFootwork } from "./IStrikingDefenceFootwork";
import { readStrikingDefenceTelegraph } from "./readStrikingDefenceTelegraph";
import { readStrikingDefenceSide } from "./readStrikingDefenceSide";
import { prepareStrikingDefenceFootwork } from "./prepareStrikingDefenceFootwork";
import { readStrikingDefenceWindows } from "./readStrikingDefenceWindows";
import { prepareStrikingDefenceGeometry } from "./prepareStrikingDefenceGeometry";

/** Prepare the chosen staged response on its authored time and retain the original refusals. */
export function prepareStrikingDefence(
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
  )?.time;
  const decisive: number | undefined =
    humanContactSeconds(attack.motion) ??
    shown;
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
    (attack.motion.events.find((e) => e.name === "launch")?.time ?? 0);
  const hit: number = attack.offset + decisive;
  const movement: number = readStrikingDefenceDuration(context.skill);
  const decided: IAutoMovieMotionHumanDefenceOutcome.IDecision =
    AutoMovieMotionHumanWeapon.defend(context, {
      attack: { launch, hit, telegraph: readStrikingDefenceTelegraph(attack) },
      movement,
      ...(p.outcome === undefined ? {} : { forced: p.outcome }),
    });
  const begin: number = Math.max(0, decided.start - context.offset);
  const contact: number = hit - context.offset;
  const hold: number = Math.max(begin + movement, contact + 0.05);
  const recovery: number =
    STRIKING_SKILL_TIMING.HAND_RECOVERY * readStrikingRecoveryFactor(context.skill);
  const end: number = hold + recovery;
  const events: IAutoMovieMotionEvent[] = [
    { name: "read", time: begin },
    { name: "set", time: Math.min(end, begin + movement) },
    { name: "contact", time: Math.min(end, Math.max(0, contact)) },
    { name: "recovered", time: end },
  ];
  const timing: IStrikingDefenceTiming = {
    region,
    attack,
    begin,
    movement,
    hold,
    recovery,
    end,
    read: Math.max(context.offset, decided.start),
  };
  const lead: AutoMovieHumanSide = readStrikingEntryLead(context.entry);
  const checking: AutoMovieHumanSide | undefined =
    p.kind === "check" ? readStrikingDefenceSide(region, lead) : undefined;
  const support: IStrikingDefenceFootwork | undefined = prepareStrikingDefenceFootwork(
    context,
    timing,
    checking,
  );
  // Before the read the defender holds the guard without sampling the
  // attacker. The observation looks back in time.
  const contacts: IAutoMovieMotionHumanContactWindow[] =
    readStrikingDefenceWindows(checking, timing, support);
  const waiting: IAutoMovieMotionHumanActionPlan["posture"] = prepareIdle(
    context,
    lead,
    support,
  );
  const observe = prepareStrikingDefenceGeometry(context, timing, support);
  const shape: IMotionPreparedValue<IAutoMovieMotionHumanActionPlan.Read> =
    motionPrepared(observe, (): Error =>
      strikingReadBack("defend", context.subject),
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

function prepareIdle(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDefend.IParams>,
  lead: AutoMovieHumanSide,
  support: IStrikingDefenceFootwork | undefined,
): IAutoMovieMotionHumanActionPlan["posture"] {
  const legs: ReturnType<typeof prepareStrikingLegGoals> =
    prepareStrikingLegGoals(
      context.body,
      readStrikingEntryFeet(context.entry),
    );
  const guard: ReturnType<typeof prepareStrikingStanceGuard> =
    prepareStrikingStanceGuard(context.body, { lead });
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const joints: IAutoMovieMotionHumanPosture["joints"] = {
    ...entry.joints,
    ...readStrikingStanceJoints(entry.joints),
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

type IPlanAt = {
  at?: IPlanAtAt;
};

type IPlanAtAt = {
  kind: string;
  subject?: string;
  region?: AutoMovieHumanoidRegion;
};
