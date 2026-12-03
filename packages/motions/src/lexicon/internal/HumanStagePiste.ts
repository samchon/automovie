import { AutoMovieEngineComposition } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieChain,
  IAutoMovieCompositionSequence,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanStageBladeFootwork,
  IAutoMovieMotionHumanSword,
  IAutoMovieMotionHumanSwordParry,
  IAutoMovieMotionTarget,
  IAutoMovieSchedule,
  IAutoMovieScheduleEntry,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanStrike } from "../../striking/AutoMovieMotionHumanStrike";
import { HumanPisteTarget } from "./HumanPisteTarget";

/*
 * A two-performer bout on a piste or a kendo court. The opening distance is
 * authored by the marks; each advance of the approach covers at most 0.3 m
 * (`HumanStagePiste.ADVANCE`, about a foot, provisional) in the `duration` the
 * take gives it, so the approach lasts the advances' count times that. The epee
 * scores a double touch when the two touches fall within 0.04 s
 * (`HumanStagePiste.DOUBLE`, FIE). The attack is the weapon's own blade timing
 * (`IAutoMovieMotionHumanSword`): a lunge's point at 2.6 to 3.2 m/s for foil
 * and epee, a cut at 6 to 10 m/s for sabre and kendo. From their opening marks
 * both close the distance in advances of the weapon's own footwork, then the
 * first attacks and the screenplay's result decides the exchange. A touch for
 * the first lands its attack; one for the second has the attack parried and the
 * second riposte; the epee's double touch lands both attacks at one instant,
 * each blade following the other performer as it lunges; no touch has the
 * attack parried and left there. The result is announced at the decisive
 * instant of the touch that scores, or of the parry that closes the attack.
 *
 * The rules are checked before anything is placed. A touch must aim at the
 * weapon's valid target (FIE Technical Rules): the foil's trunk, every region
 * for the epee, and for the sabre every region above the waist. A kendo strike
 * must aim at a struck region of the opponent's armour (FIK, The Regulations of
 * Kendo Shiai and Shinpan, Articles 12 and 14): the men, the kote, either side
 * of the do or the tsuki. Only the epee scores a double touch. The blade
 * actions refuse a target out of reach.
 */
export namespace HumanStagePiste {
  /*
   * The weapon of the bout.
   */
  export type Kind = "foil" | "epee" | "sabre" | "kendo";

  /*
   * The result the screenplay gives the two performers.
   */
  export type Result = "first" | "second" | "both" | "none";

  /*
   * One performer's preparation, marks, blade and target.
   */
  export interface IActor {
    /*
     * Chain that prepares the performer on its opening mark, the blade taken in
     * hand.
     */
    chain: AutoMovieMotionHumanChainCore;

    /*
     * Direction of the mark shift from the performer's heading on its opening
     * mark.
     */
    direction: IAutoMovieMotionHumanStageBladeFootwork.Direction;

    /*
     * Forward lead, or the lead read by the footwork law when omitted.
     */
    lead?: AutoMovieHumanSide;

    /*
     * Positive horizontal distance the performer's approach covers to its
     * lunging mark, in metres, in advances of at most `ADVANCE`.
     */
    distance: number;

    /*
     * The held blade's prop subject.
     */
    blade: string;

    /*
     * Where this performer's attack or reply lands on the other: a body region
     * for fencing, a struck point of the worn armour for kendo.
     */
    target: IAutoMovieMotionTarget;
  }

  /*
   * Two performers, the footwork's clock and the screenplay's result.
   */
  export interface ITake {
    /*
     * Unique prefix of the bout's schedule anchors.
     */
    anchor: string;

    /*
     * The weapon.
     */
    kind: Kind;

    /*
     * The performer who attacks first.
     */
    first: IActor;

    /*
     * The performer who answers.
     */
    second: IActor;

    /*
     * Positive common duration of each advance of the approach, in seconds.
     */
    duration: number;

    /*
     * Share in [0, 1] of the shift's duration for its `propCue` editing event;
     * none when absent.
     */
    cue?: number;

    /*
     * Scripted result of the exchange.
     */
    result: Result;

    /*
     * Optional opening separation and minimum reserve between the floor marks,
     * both in metres.
     */
    reserve?: readonly [opening: number, minimum: number];
  }

  /*
   * The screenplay's result at its actual film time.
   */
  export interface IAnnouncement {
    /*
     * Absolute film seconds of the decisive instant that scores or closes the
     * exchange.
     */
    time: number;

    /*
     * Result from the screenplay.
     */
    result: Result;
  }

  /*
   * The composition to place and its result reader.
   */
  export interface IPlaced {
    /*
     * The shift and then the exchange, both preparatory chains included.
     */
    composition: IAutoMovieCompositionSequence;

    /*
     * Reads the result only when its deciding action was placed whole within
     * its span.
     */
    announced: (schedule: IAutoMovieSchedule) => IAnnouncement | undefined;
  }

  /*
   * The longest gap between two touches the epee scores as a double touch,
   * seconds: the lower end of the 40 to 50 ms the FIE sets for its apparatus.
   */
  export const DOUBLE: number = 0.04;

  /*
   * The longest single advance of the approach, metres: about one foot's
   * length, the fencing advance's step (provisional), inside the footwork law's
   * longest mark shift for every canonical body.
   */
  export const ADVANCE: number = 0.3;

  /*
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
  export function compose(take: ITake): IPlaced {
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
      Math.ceil(Math.max(take.first.distance, take.second.distance) / ADVANCE),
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
            playing: shift(take, take.first, index, count, `${anchor}.first`),
          },
          {
            chain: index === 0
              ? take.second.chain
              : AutoMovieMotionHumanChain.subject(second),
            playing: shift(take, take.second, index, count, `${anchor}.second`),
          },
        ]),
      );
    }
    const exchange: IAutoMovieChain = bout(take);
    const anchors: IAnchors = deciding(take);
    const decides: (schedule: IAutoMovieSchedule) => number | undefined =
      prepareDecisive(anchors.decides);
    const accompanies: ((schedule: IAutoMovieSchedule) => number | undefined) | undefined =
      anchors.with === undefined ? undefined : prepareDecisive(anchors.with);
    return {
      composition: AutoMovieEngineComposition.sequence(...approach, exchange),
      announced: (schedule: IAutoMovieSchedule): IAnnouncement | undefined => {
        const time: number | undefined = decides(schedule);
        if (time === undefined) return undefined;
        if (accompanies !== undefined) {
          const other: number | undefined = accompanies(schedule);
          if (other === undefined || Math.abs(other - time) > DOUBLE)
            return undefined;
        }
        return { time, result: take.result };
      },
    };
  }

  /*
   * The advance a cut is carried by: the sabre's lunge, kendo's stepping
   * strike.
   */
  function carryOf(
    kind: Kind,
  ): IAutoMovieMotionHumanSword.IAttack["advance"] {
    return kind === "sabre" ? "lunge" : kind === "kendo" ? "step" : undefined;
  }

  /*
   * Each advance shifts both performers on one clock, each its share of its
   * approach.
   */
  function shift(
    take: ITake,
    { direction, distance, lead }: IActor,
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

  /*
   * The anchors of the deciding actions of a take.
   */
  function deciding(take: ITake): IAnchors {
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

  /*
   * The exchange after the shift, as the result calls for it.
   */
  function bout(take: ITake): IAutoMovieChain {
    const { anchor, kind, first, second } = take;
    const pointed: boolean = kind === "foil" || kind === "epee";
    const attackTemplate: IAutoMovieMotionHumanPlaying<IAutoMovieMotionHumanSword.IAttack>["template"] =
      pointed
        ? AutoMovieMotionHumanStrike.lunge
        : AutoMovieMotionHumanStrike.cut;
    const attackName: "lunge" | "cut" = pointed ? "lunge" : "cut";
    const carry: IAutoMovieMotionHumanSword.IAttack["advance"] = carryOf(kind);
    function strike(
      actor: IActor,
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

  /*
   * Read a placed action's decisive instant while it lies within its span.
   */
  function prepareDecisive(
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

  /*
   * The anchors whose decisive instants decide the result.
   */
  interface IAnchors {
    /*
     * The action that scores or closes the exchange.
     */
    decides: string;

    /*
     * The second touch of a double touch.
     */
    with?: string;
  }
}
