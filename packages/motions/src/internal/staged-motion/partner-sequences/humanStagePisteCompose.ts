import { AutoMovieEngineComposition } from "@automovie/engine";
import type {
  IAutoMovieChain,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanStageBladeFootwork,
  IAutoMovieMotionHumanSword,
  IAutoMovieMotionHumanSwordParry,
  IAutoMovieSchedule,
  IAutoMovieScheduleEntry,
} from "@automovie/interface";
import { AutoMovieMotionHumanChain } from "../../../chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanStrike } from "../../../striking/AutoMovieMotionHumanStrike";
import { HumanPisteTarget } from "./HumanPisteTarget";
import type { IHumanStagePisteTake } from "./IHumanStagePisteTake";
import type { IHumanStagePistePlaced } from "./IHumanStagePistePlaced";
import { HUMAN_STAGE_PISTE_ADVANCE } from "./HUMAN_STAGE_PISTE_ADVANCE";
import type { IHumanStagePisteAnnouncement } from "./IHumanStagePisteAnnouncement";
import { HUMAN_STAGE_PISTE_DOUBLE } from "./HUMAN_STAGE_PISTE_DOUBLE";
import type { IHumanStagePisteKind } from "./IHumanStagePisteKind";
import type { IHumanStagePisteActor } from "./IHumanStagePisteActor";

/**
 * Check the take against the weapon's rules, then close each performer's
 * approach in equal advances of at most `ADVANCE`, both stepping on each
 * advance's one clock, and append the exchange the result calls for. The
 * optional reserve requires enough opening space for both full translations
 * and the remaining space stated in the screenplay.
 * Parameter take: The cast, blocking, time, reserved space, targets and result.
 * Returns: The composition and its result reader.
 * When the weapon, a number, the reserved space, a
 * target or the result breaks the take's rules.
 * When the anchor is blank or one performer takes both roles.
 */
export function humanStagePisteCompose(take: IHumanStagePisteTake): IHumanStagePistePlaced {
  if (take.anchor.trim().length === 0)
    throw new Error("Give the staged bout a nonblank anchor");
  if (
    take.kind !== "foil" &&
    take.kind !== "epee" &&
    take.kind !== "sabre" &&
    take.kind !== "kendo"
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "stageKind",
      value: take.kind,
      reason: "the bout needs a fencing weapon or kendo",
      fix: "choose foil, epee, sabre or kendo",
    });
  if (take.result === "both" && take.kind !== "epee")
    throw new AutoMovieMotionHumanRefusal({
      kind: "rule",
      axis: "result",
      value: take.result,
      reason: `the ${take.kind} awards one touch at a time; only the epee scores a double touch`,
      fix: "award the touch to one performer or to neither",
    });
  AutoMovieMotionHumanRefusal.Bound.above("duration", take.duration, 0, "s");
  if (take.cue !== undefined) AutoMovieMotionHumanRefusal.Bound.within("cue", take.cue, 0, 1);
  AutoMovieMotionHumanRefusal.Bound.above(
    "first.distance",
    take.first.distance,
    0,
    "m",
  );
  AutoMovieMotionHumanRefusal.Bound.above(
    "second.distance",
    take.second.distance,
    0,
    "m",
  );
  if (take.reserve !== undefined) {
    const [opening, minimum]: readonly [number, number] = take.reserve;
    AutoMovieMotionHumanRefusal.Bound.above("openingSpace", opening, 0, "m");
    AutoMovieMotionHumanRefusal.Bound.least(
      "minimumReserve",
      minimum,
      0,
      "m",
    );
    AutoMovieMotionHumanRefusal.Bound.least(
      "stageClearance",
      opening - take.first.distance - take.second.distance,
      minimum,
      "m",
    );
  }
  HumanPisteTarget(take.kind, "first.target", take.first.target);
  HumanPisteTarget(take.kind, "second.target", take.second.target);

  // The approach closes each performer's distance in equal advances of at
  // most ADVANCE, both performers stepping on each advance's one clock.
  const count: number = Math.max(
    1,
    Math.ceil(Math.max(take.first.distance, take.second.distance) / HUMAN_STAGE_PISTE_ADVANCE),
  );
  const approach: IAutoMovieChain[] = [];
  const first: string = take.first.chain.subject;
  const second: string = take.second.chain.subject;
  if (first === second)
    throw new Error(
      `stagePiste casts one person in two roles: first is ${first}, second is ${second}`,
    );
  for (let index: number = 0; index < count; ++index) {
    const anchor: string = index === 0
      ? take.anchor
      : `${take.anchor}.${index}`;
    approach.push(
      AutoMovieMotionHumanChain.together<[
        IAutoMovieMotionHumanStageBladeFootwork.IParams,
        IAutoMovieMotionHumanStageBladeFootwork.IParams,
      ]>([
        {
          chain: index === 0
            ? take.first.chain
            : AutoMovieMotionHumanChain.subject(first),
          playing: humanStagePisteShift(take, take.first, index, count, `${anchor}.first`),
        },
        {
          chain: index === 0
            ? take.second.chain
            : AutoMovieMotionHumanChain.subject(second),
          playing: humanStagePisteShift(take, take.second, index, count, `${anchor}.second`),
        },
      ]),
    );
  }
  const exchange: IAutoMovieChain = humanStagePisteBout(take);
  const anchors: IHumanStagePisteAnchors = humanStagePisteDeciding(take);
  const decides: (schedule: IAutoMovieSchedule) => number | undefined =
    prepareHumanStagePisteDecisive(anchors.decides);
  const accompanies: ((schedule: IAutoMovieSchedule) => number | undefined) | undefined =
    anchors.with === undefined ? undefined : prepareHumanStagePisteDecisive(anchors.with);
  return {
    composition: AutoMovieEngineComposition.sequence(...approach, exchange),
    announced: (schedule: IAutoMovieSchedule): IHumanStagePisteAnnouncement | undefined => {
      const time: number | undefined = decides(schedule);
      if (time === undefined) return undefined;
      if (accompanies !== undefined) {
        const other: number | undefined = accompanies(schedule);
        if (other === undefined || Math.abs(other - time) > HUMAN_STAGE_PISTE_DOUBLE)
          return undefined;
      }
      return { time, result: take.result };
    },
  };
}

/**
 * The advance a cut is carried by: the sabre's lunge, kendo's stepping
 * strike.
 */
function humanStagePisteCarryOf(
  kind: IHumanStagePisteKind,
): IAutoMovieMotionHumanSword.IAttack["advance"] {
  return kind === "sabre" ? "lunge" : kind === "kendo" ? "step" : undefined;
}

/**
 * Each advance shifts both performers on one clock, each its share of its
 * approach.
 */
function humanStagePisteShift(
  take: IHumanStagePisteTake,
  { direction, distance, lead }: IHumanStagePisteActor,
  index: number,
  count: number,
  anchor: string,
): IAutoMovieMotionHumanPlaying<IAutoMovieMotionHumanStageBladeFootwork.IParams> {
  return {
    name: "stageBladeFootwork",
    template: AutoMovieMotionHumanStrike.stageBladeFootwork,
    anchor,
    params: {
      style: take.kind,
      direction,
      distance: distance / count,
      duration: take.duration,
      ...(take.cue === undefined || index > 0 ? {} : { propCue: take.cue }),
      ...(lead === undefined ? {} : { lead }),
    },
  };
}

/**
 * The anchors of the deciding actions of a take.
 */
function humanStagePisteDeciding(take: IHumanStagePisteTake): IHumanStagePisteAnchors {
  switch (take.result) {
    case "first":
      return { decides: `${take.anchor}.attack` };
    case "second":
      return { decides: `${take.anchor}.reply` };
    case "both":
      return {
        decides: `${take.anchor}.attack`,
        with: `${take.anchor}.counter`,
      };
    case "none":
      return { decides: `${take.anchor}.parry` };
  }
}

/**
 * The exchange after the shift, as the result calls for it.
 */
function humanStagePisteBout(take: IHumanStagePisteTake): IAutoMovieChain {
  const { anchor, kind, first, second } = take;
  const pointed: boolean = kind === "foil" || kind === "epee";
  const attackTemplate: IAutoMovieMotionHumanPlaying<IAutoMovieMotionHumanSword.IAttack>["template"] =
    pointed
      ? AutoMovieMotionHumanStrike.lunge
      : AutoMovieMotionHumanStrike.cut;
  const attackName: "lunge" | "cut" = pointed ? "lunge" : "cut";
  const carry: IAutoMovieMotionHumanSword.IAttack["advance"] = humanStagePisteCarryOf(kind);
  function strike(
    actor: IHumanStagePisteActor,
    outcome: IAutoMovieMotionHumanSword.IAttack["outcome"],
  ): IAutoMovieMotionHumanSword.IAttack {
    return {
      blade: actor.blade,
      target: actor.target,
      outcome,
      ...(carry === undefined ? {} : { advance: carry }),
    };
  }
  const attacker: AutoMovieMotionHumanChainCore =
    AutoMovieMotionHumanChain.subject(first.chain.subject);
  const answerer: AutoMovieMotionHumanChainCore =
    AutoMovieMotionHumanChain.subject(second.chain.subject);
  const attack: string = `${anchor}.attack`;
  const lands: boolean = take.result === "first" || take.result === "both";
  const opening: AutoMovieMotionHumanChainCore = attacker.play({
    name: attackName,
    template: attackTemplate,
    params: strike(first, lands ? "lands" : "parried"),
    anchor: attack,
  });
  if (take.result === "first") return opening;
  if (take.result === "both")
    return opening.with(
      answerer
        .play({
          name: attackName,
          template: attackTemplate,
          params: strike(second, "lands"),
          anchor: `${anchor}.counter`,
        })
        .sync({ of: attack, align: "stroke" }),
    );
  const parry: IAutoMovieMotionHumanSwordParry.IParry = {
    blade: second.blade,
    against: attack,
  };
  const closed: AutoMovieMotionHumanChainCore = answerer
    .play({
      name: "parry",
      template: AutoMovieMotionHumanStrike.parry,
      params: parry,
      anchor: `${anchor}.parry`,
    })
    .sync({ of: attack, align: "stroke" });
  if (take.result === "none") return opening.with(closed);
  const reply: IAutoMovieMotionHumanSword.IAttack = {
    blade: second.blade,
    target: second.target,
    ...(carry === undefined ? {} : { advance: carry }),
  };
  return opening.with(
    closed.play({
      name: pointed ? "riposte" : "cut",
      template: pointed
        ? AutoMovieMotionHumanStrike.riposte
        : AutoMovieMotionHumanStrike.cut,
      params: reply,
      anchor: `${anchor}.reply`,
    }),
  );
}

/**
 * Read a placed action's decisive instant while it lies within its span.
 */
function prepareHumanStagePisteDecisive(
  anchor: string,
): (schedule: IAutoMovieSchedule) => number | undefined {
  return (schedule: IAutoMovieSchedule): number | undefined => {
    const entry: IAutoMovieScheduleEntry | undefined = schedule.entries.find(
      (row): boolean => row.intent.anchor === anchor,
    );
    if (entry === undefined) return undefined;
    const time: number | undefined =
      entry.contact ??
      entry.events?.find((row): boolean => row.name === "stroke")?.time;
    return time !== undefined && entry.start <= time && time < entry.end
      ? time
      : undefined;
  };
}

/**
 * The anchors whose decisive instants decide the result.
 */
interface IHumanStagePisteAnchors {
  /**
   * The action that scores or closes the exchange.
   */
  decides: string;

  /**
   * The second touch of a double touch.
   */
  with?: string;
}
