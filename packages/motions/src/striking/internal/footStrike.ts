import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFootStrike,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../compose/internal/AutoMovieMotionHumanBase";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { motionClock } from "../../compose/internal/motionClock";
import { motionPrepared } from "../../compose/internal/motionPrepared";
import { HumanTrunk } from "../../everyday/internal/HumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanFoot } from "../../posture/internal/HumanFoot";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { CloseStrikeLegs } from "./CloseStrikeLegs";
import { FootStrikeForms } from "./FootStrikeForms";
import { FootStrikeLeg } from "./FootStrikeLeg";
import { FootStrikeTilt } from "./FootStrikeTilt";
import { KickForm } from "./KickForm";
import { StrikingBody } from "./StrikingBody";
import { StrikingSkill } from "./StrikingSkill";
import { StrikingStance } from "./StrikingStance";
import { StrikingTarget } from "./StrikingTarget";
import { footStrikeChamber } from "./footStrikeChamber";
import { footStrikeContacts } from "./footStrikeContacts";

/*
 * The foot strikes (`IAutoMovieMotionHumanFootStrike`): the kicking ankle from
 * its plant through a chamber to the contact and back, the support leg planted
 * on its ball, the pelvis turned, spun or lifted as the technique and its
 * modifiers ask.
 *
 * The ankle's goal is the contact point's: the foot turned to the technique's
 * attitude (`StrikingBody.foot`) and the ankle placed so the heel or sole lands
 * on the target. A leg asked higher than the hip's range reaches tilts the body
 * away through the support hip (`FootStrikeTilt`). A contact beyond the leg's
 * reach is moved along the hip's line to the leg's full reach, where it lands
 * short, as a capoeira kick passes the partner across the roda; a sweep that
 * cannot reach the partner's ankle is refused with the distance. The chamber
 * folds the knee in front of the hip (above it for an axe kick, on the far side
 * of the travel for a hook or a crescent), and the extension aims through the
 * target so it meets it at 0.82 of its unit, after its peak speed. The knee
 * bends toward the line between the hip and the ankle's goal, raised.
 */
export namespace footStrike {
  /*
   * Action key.
   */
  export const name: AutoMovieMotionHumanActionKey = "footStrike";

  /*
   * Cancel table: a foot strike chains into another from its impact.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
    footStrike: [
      {
        window: { start: "impact", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: 0.12,
      },
    ],
  };

  /*
   * The share of the extension unit at which the foot meets the target (Wąsik
   * 2011).
   */
  export const MEET: number = 0.82;

  /*
   * A side kick's launch to contact, seconds: the middle of Pieter and Pieter's
   * 0.70 to 0.84 s.
   */
  export const SIDE: number = 0.77;

  /*
   * The round kick's preparation, chamber and extension to contact, seconds
   * (Gavagan and Sayers 2017).
   */
  export const KICK: number = 0.074 + 0.25 * 1.02;

  /*
   * The round kick's recoil, seconds (Gavagan and Sayers 2017).
   */
  export const RECOIL: number = 0.65;

  /*
   * The share of the chamber the kicking foot stays planted before it leaves
   * (provisional).
   */
  export const RELEASE: number = 0.1;

  /*
   * The share of the foot's rise it leads its travel by, and of its return it
   * sets down after (provisional).
   */
  export const LEAD: number = 0.2;

  /*
   * The share of the leg's length a low target is reached at, short of straight
   * (provisional).
   */
  export const STRAIGHT: number = 0.97;

  /*
   * The most the hips drop for a low target, a share of the leg's length
   * (provisional).
   */
  export const DROP: number = 0.25;

  /*
   * A jump's added time and its height, a share of the leg (provisional).
   */
  export const JUMP: readonly [seconds: number, height: number] = [0.15, 0.25];

  /*
   * Plan a foot strike.
   * Parameter context: The action's context.
   * Returns: The plan, whose decisive instant is `impact`.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFootStrike.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const p: IAutoMovieMotionHumanFootStrike.IParams = context.params;
    const body: IAutoMovieMotionHumanBody = context.body;
    const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const lead: AutoMovieHumanSide = StrikingTarget.lead(context.entry);
    const rear: AutoMovieHumanSide = StrikingStance.rear({ lead });
    const side: AutoMovieHumanSide = p.leg === "lead" ? lead : rear;
    const support: AutoMovieHumanSide = side === "left" ? "right" : "left";
    const form: FootStrikeForms.IForm = FootStrikeForms.FORMS[p.technique];

    // Timing: the side kick's own execution, else the kick's, a spin and a
    // jump adding theirs, skill scaling as the kick's.
    const strike: number = StrikingSkill.strike(context.skill);
    const spinTime: number = p.spin === true ? KICK : 0;
    const jumpTime: number = p.jump === true ? JUMP[0] : 0;
    const shown: number =
      ((p.technique === "side" ? SIDE : KICK) + spinTime + jumpTime) * strike;
    const recoil: number = RECOIL * StrikingSkill.recovery(context.skill);
    const duration: number = shown + recoil;
    const chamber: number =
      spinTime * strike + 0.5 * (shown - spinTime * strike);
    const clock: IAutoMovieMotionClock = motionClock(duration, [
      { name: "launch", seconds: 0 },
      { name: "chamber", seconds: chamber },
      { name: "impact", seconds: shown },
      { name: "recovered", seconds: duration },
    ]);
    function share(seconds: number): number {
      return seconds <= shown
        ? AutoMovieEngineMotionSampling.minimumJerkShare(seconds / shown)
        : 1 -
            AutoMovieEngineMotionSampling.minimumJerkShare(
              (seconds - shown) / recoil,
            );
    }

    // The geometry reads the target as the placed performance shows it: the
    // plan solves it when it is prepared, as the close strike's is, and each
    // read before that builds it cold on the performance as placed so far.
    function build(): IAutoMovieMotionHumanActionPlan {
      // The target, the line and the form's directions.
      const target: IAutoMovieVector3 = StrikingTarget.aim(
        context,
        p.at,
        context.start,
        (): number => m.hipHeight,
      );
      const line: IAutoMovieVector3 = StrikingTarget.line(
        entry.root,
        target,
        entry.yaw,
      );
      const left: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.cross(FootStrikeForms.UP, line),
      );
      const outward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        left,
        side === "left" ? 1 : -1,
      );
      const travel: IAutoMovieVector3 = form.travel(line, left, outward);
      let rotation: IAutoMovieQuaternion = StrikingBody.foot(
        form.toes(line, left, outward),
        form.instep(line, left, outward),
      );

      // The lower body: a side kick turns the kicking hip to the target, a back
      // kick turns away on the support ball, a spin turns a whole turn first.
      const sign: number = side === "left" ? -1 : 1;
      const turn: number = p.technique === "side" ? 90 * sign : 0;
      const away: number = p.technique === "back" ? 180 * sign : 0;
      const whole: number = p.spin === true ? 360 * sign : 0;
      function spun(seconds: number): number {
        return (
          whole *
            AutoMovieEngineMotionSampling.minimumJerkShare(
              Math.min(1, seconds / Math.max(1e-6, spinTime * strike)),
            ) +
          away * share(seconds)
        );
      }
      const lift: number = JUMP[1] * (m.thigh + m.shank);
      function hop(seconds: number): number {
        return p.jump === true &&
          seconds > chamber &&
          seconds < shown + 0.5 * JUMP[0]
          ? lift *
              Math.sin(
                (Math.PI * (seconds - chamber)) /
                  (shown + 0.5 * JUMP[0] - chamber),
              )
          : 0;
      }
      const feet: ReturnType<typeof StrikingTarget.feet> = StrikingTarget.feet(
        context.entry,
      );
      function lowerWith(
        drop: number,
        tilt?: CloseStrikeLegs.ITilt,
      ): IAutoMovieMotionHumanPrimitive {
        return CloseStrikeLegs(body, entry, feet, support, {
          duration,
          turn,
          lean: 0,
          shift: { x: 0, y: 0, z: 0 },
          share,
          spin: spun,
          hop,
          drop,
          free: side,
          // The support rises onto its ball with the strike, as a round
          // kick's does (`KickForm.PIVOT`).
          raise: KickForm.PIVOT.raise,
          ...(tilt === undefined ? {} : { tilt }),
        });
      }
      function hipOf(
        primitive: IAutoMovieMotionHumanPrimitive,
        seconds: number = shown,
      ): IAutoMovieVector3 {
        return HumanTrunk.resolve(
          body,
          primitive.write(entry, seconds),
          undefined,
          undefined,
          new Set<AutoMovieHumanoidBone>([`${side}UpperLeg`]),
        ).get(`${side}UpperLeg`)!.worldPosition;
      }
      const offset: IAutoMovieVector3 = HumanFoot.point(
        body,
        side,
        form.contact,
        {
          ankle: { x: 0, y: 0, z: 0 },
          rotation,
        },
      );
      let ankle: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        target,
        offset,
      );
      const reach: number = m.thigh + m.shank;

      // A low target drops the hips, the support knee bending, until the leg
      // reaches it a little short of straight, at most `DROP` of the leg.
      const standing: IAutoMovieVector3 = hipOf(lowerWith(0));
      const level: number = Math.hypot(
        ankle.x - standing.x,
        ankle.z - standing.z,
      );
      const straight: number = STRAIGHT * reach;
      const drop: number =
        level < straight &&
        AutoMovieEngineVector3.distance(ankle, standing) > straight
          ? Math.min(
              DROP * reach,
              Math.max(
                0,
                standing.y -
                  ankle.y -
                  Math.sqrt(straight * straight - level * level),
              ),
            )
          : 0;
      const dropped: IAutoMovieMotionHumanPrimitive = lowerWith(drop);
      const low: IAutoMovieVector3 = drop === 0 ? standing : hipOf(dropped);
      // A leg asked higher than the hip's range reaches at its azimuth tilts
      // the body away from it through the support hip, at most
      // `KickForm.LEAN_MOST` (`FootStrikeTilt`); the contact is placed again
      // from the tilted hip below.
      const tilt: CloseStrikeLegs.ITilt | undefined = FootStrikeTilt(
        side,
        dropped.write(entry, shown).yaw,
        low,
        ankle,
        m.thigh,
        m.shank,
      );
      const lower: IAutoMovieMotionHumanPrimitive =
        tilt === undefined ? dropped : lowerWith(drop, tilt);
      const hip: IAutoMovieVector3 = tilt === undefined ? low : hipOf(lower);
      // A sweep that cannot reach the partner's ankle is refused: it has no
      // miss to show.
      if (
        p.technique === "sweep" &&
        p.at.kind === "person" &&
        AutoMovieEngineVector3.distance(ankle, hip) > reach
      )
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "at",
          value: AutoMovieEngineVector3.distance(ankle, hip),
          reason: `the sweep needs ${AutoMovieEngineVector3.distance(ankle, hip).toFixed(3)} m from the hip to the partner's ankle, beyond the leg's ${reach.toFixed(3)} m`,
          fix: "stand closer to the partner, or sweep a nearer leg",
        });
      function clamp(goal: IAutoMovieVector3): IAutoMovieVector3 {
        return AutoMovieEngineVector3.distance(goal, hip) > reach
          ? AutoMovieEngineVector3.add(
              hip,
              AutoMovieEngineVector3.scale(
                AutoMovieEngineVector3.normalize(
                  AutoMovieEngineVector3.subtract(goal, hip),
                ),
                reach,
              ),
            )
          : goal;
      }
      ankle = clamp(ankle);

      // The knee bends toward the line between the hip and the ankle, raised,
      // its turn about the leg kept inside the hip's twist range
      // (`FootStrikeTilt.knee`).
      const pelvis: IAutoMovieQuaternion = humanPostureHeading(
        lower.write(entry, shown),
      );
      function hinted(at: IAutoMovieVector3): IAutoMovieVector3 {
        return FootStrikeTilt.knee(
          side,
          pelvis,
          hip,
          at,
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.lerp(hip, at, 0.5),
            AutoMovieEngineVector3.scale(FootStrikeForms.UP, 0.25 * m.thigh),
          ),
        );
      }
      // The foot's attitude is the form's, turned square to the shank it
      // ends (the knee placed toward its hint by the two links' closed form),
      // so the ankle stays near neutral at the contact whatever the target's
      // height and however far the knee is bent there; the ankle is placed
      // again for that attitude.
      function square(
        v: IAutoMovieVector3,
        along: IAutoMovieVector3,
      ): IAutoMovieVector3 {
        return AutoMovieEngineVector3.subtract(
          v,
          AutoMovieEngineVector3.scale(
            along,
            AutoMovieEngineVector3.dot(v, along),
          ),
        );
      }
      for (let i: number = 0; i < 2; ++i) {
        const leg: IAutoMovieVector3 = FootStrikeTilt.shank(
          hip,
          ankle,
          hinted(ankle),
          m.thigh,
          m.shank,
        );
        const toes: IAutoMovieVector3 = square(
          form.toes(line, left, outward),
          leg,
        );
        if (AutoMovieEngineVector3.length(toes) < 1e-3) break;
        const pointing: IAutoMovieVector3 =
          AutoMovieEngineVector3.normalize(toes);
        rotation = StrikingBody.foot(
          pointing,
          AutoMovieEngineVector3.normalize(
            square(square(form.instep(line, left, outward), leg), pointing),
          ),
        );
        ankle = clamp(
          AutoMovieEngineVector3.subtract(
            target,
            HumanFoot.point(body, side, form.contact, {
              ankle: { x: 0, y: 0, z: 0 },
              rotation,
            }),
          ),
        );
      }

      // The chamber: the knee folded before the hip (`footStrikeChamber`).
      const authored: IAutoMovieVector3 = footStrikeChamber({
        technique: p.technique,
        hip,
        ankle,
        line,
        travel,
        reach,
      });
      // The chamber's thigh within the hip's range, the body tilted there by
      // its share of the contact's tilt (`FootStrikeTilt.chambered`).
      const folded: IAutoMovieVector3 = FootStrikeTilt.chambered(
        side,
        lower.write(entry, chamber).yaw,
        hipOf(lower, chamber),
        authored,
        m.thigh,
        m.shank,
        (tilt?.degrees ?? 0) * share(chamber),
      );
      const through: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        folded,
        AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.subtract(ankle, folded),
          1 / AutoMovieEngineMotionSampling.minimumJerkShare(MEET),
        ),
      );
      const knee: IAutoMovieVector3 = hinted(ankle);
      const release: number = RELEASE * chamber;
      const leg: IAutoMovieMotionHumanPrimitive = FootStrikeLeg({
        body,
        pose: context.entry.pose,
        entry,
        lower,
        side,
        feet,
        release,
        chamber,
        shown,
        recoil,
        duration,
        folded,
        through,
        knee,
        ankle,
        rotation,
        lead: LEAD,
        meet: MEET,
        // Every airborne goal inside the hip's whole range, the body tilted
        // there by its share of the contact's tilt.
        reachable: (
          point: IAutoMovieVector3,
          seconds: number,
        ): IAutoMovieVector3 =>
          FootStrikeTilt.chambered(
            side,
            lower.write(entry, seconds).yaw,
            hipOf(lower, seconds),
            point,
            m.thigh,
            m.shank,
            (tilt?.degrees ?? 0) * share(seconds),
            1,
          ),
      });
      // The support foot stands on its ball throughout, or around the jump's
      // flight.
      const flight: readonly [number, number] = [
        chamber / duration,
        (shown + 0.5 * JUMP[0]) / duration,
      ];
      const contacts: IAutoMovieMotionHumanContactWindow[] = footStrikeContacts(
        {
          side,
          support,
          release,
          duration,
          jump: p.jump === true,
          flight,
        },
      );
      return composeMotionHumanAction({
        base: AutoMovieMotionHumanBase.still(duration, entry, contacts),
        clock,
        primitives: [lower, leg],
      });
    }
    const shape: motionPrepared.IValue<IAutoMovieMotionHumanActionPlan> =
      motionPrepared(build);
    return {
      duration,
      events: clock.events(),
      contact: "impact",
      get contacts(): IAutoMovieMotionHumanActionPlan["contacts"] {
        return shape.read().contacts;
      },
      posture: (
        ...args: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>
      ): IAutoMovieMotionHumanPosture => shape.read().posture(...args),
      prepare: (): void => shape.prepare().prepare?.(),
    };
  }
}
