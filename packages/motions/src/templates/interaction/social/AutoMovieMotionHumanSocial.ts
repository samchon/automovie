import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSocial,
  IAutoMovieMotionHumanPartSupport,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanRepeat,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanGroup as Group } from "../../../primitives/human/authoring/group/AutoMovieMotionHumanGroup";
import { AutoMovieMotionHumanMeeting as Meeting } from "../../../primitives/human/authoring/group/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanGrappling as Grappling } from "../grappling/AutoMovieMotionHumanGrappling";
import { AutoMovieMotionHumanTouch as Touch } from "../touch/AutoMovieMotionHumanTouch";
import { contactPlay } from "../../../internal/play/contactPlay";

type Operand = contactPlay.Operand;
type Play = contactPlay.Play;
type Role = contactPlay.Role;
type Timing = contactPlay.Timing;
const { sequence: contactSequence } = contactPlay;

type Actor = Omit<Role, "role">;
type Pair = readonly [Play, Play];
type Five = Omit<Touch.IFive, "kind" | "role">;

/** Role plays are returned in cast order for placement on the participants' chains. */
export namespace AutoMovieMotionHumanSocial {
  export interface IPartner extends Timing {
    partner: string;
  }

  /** Keep the authored speaking gap in the listener's ear frame. */
  export function whisper(props: IPartner & { offset: IAutoMovieRigidTransform }): Play {
    return { ...Touch.kiss({ ...props, target: { type: "site", entity: props.partner, site: "earLeft" } }),
      name: "whisper" };
  }

  /** Follow the left cheek until release. */
  export function cheekKiss(props: IPartner): Play {
    return { ...Touch.kiss({ ...props, target: { type: "site", entity: props.partner, site: "cheekLeft" } }),
      name: "cheekKiss" };
  }

  /** Follow the forehead until release. */
  export function foreheadKiss(props: IPartner): Play {
    return { ...Touch.kiss({ ...props, target: { type: "site", entity: props.partner, site: "forehead" } }),
      name: "foreheadKiss" };
  }

  export interface IPress extends Timing {
    side: AutoMovieHumanSide;
    target: IAutoMovieMotionFrameTarget;
    /** Authored live approach reaction delay in seconds when tracking a moving partner. */
    delay?: number;
  }

  /** Two palm strokes to the shoulder and back to the supplied clearance. */
  export function shoulderPat(props: IPress & { away: IAutoMovieMotionFrameTarget }): Play {
    return stroke("shoulderPat", props, props.away, 2, "palm");
  }

  /** One fingertip sweep from the selected site. */
  export function flickOff(props: IPress & { to: IAutoMovieMotionFrameTarget }): Play {
    return stroke("flickOff", props, props.to, 1, "indexPad");
  }

  function stroke(
    name: string, props: IPress, to: IAutoMovieMotionFrameTarget, count: number, surface: "palm" | "indexPad",
  ): Play {
    const { side, target, delay } = props;
    const effector = { type: "hand" as const, side, surface };
    return { ...Touch.touch({ ...props, hands: [{
      side, target, surface,
      ...(delay === undefined ? {} : { delay }),
      repeat: {
        count, cycleSeconds: props.hold / count,
        stroke: { type: "between", from: { effector, target }, to: { effector, target: to } },
      },
    }] }), name };
  }

  /** Rest the palm on the moving target. */
  export function comfort(props: IPress): Play {
    return { ...Touch.touch({ ...props, hands: [{
      side: props.side, target: props.target, surface: "palm",
      freedom: { type: "slab", normal: { x: 0, y: 1, z: 0 } },
      ...(props.delay === undefined ? {} : { delay: props.delay }),
    }] }), name: "comfort" };
  }

  /** Sustain a flat palm for the authored press interval. */
  export function firmPress(props: IPress): Play {
    return { ...Touch.touch({ ...props, hands: [{
      side: props.side, target: props.target, surface: "palm", shape: "flat",
      freedom: { type: "slab", normal: { x: 0, y: 1, z: 0 } },
      ...(props.delay === undefined ? {} : { delay: props.delay }),
    }] }), name: "firmPress" };
  }

  /** One participant in a closed-fist greeting. */
  export function fistBump(props: Five & Pick<Touch.IFive, "role">): Play {
    return Touch.highFive({ ...props, kind: "fistBump" });
  }

  /** One participant in the low palm meeting. */
  export function lowFive(props: Five & Pick<Touch.IFive, "role">): Play {
    return Touch.highFive({ ...props, kind: "lowFive" });
  }

  /** Meet closed fists without requiring a finger hook. */
  export function pinkyPromise(props: Five & Pick<Touch.IFive, "role">): Play {
    const play = fistBump(props);
    return contactPlay("pinkyPromise", props, play.binding!.groups!.contact!, "meet", "rebound",
      { role: props.role, participants: props.participants });
  }

  /** Both hands use the same negotiated meeting. */
  export function bump(props: Five): Pair {
    return [fistBump({ ...props, role: "initiator" }), fistBump({ ...props, role: "responder" })];
  }

  /** Meet held rims, or mime the toast with closed hands. */
  export function toast(props: Five): Pair {
    return [
      Touch.highFive({ ...props, kind: "toast", role: "initiator" }),
      Touch.highFive({ ...props, kind: "toast", role: "responder" }),
    ];
  }

  /** The two pairs have independent meeting geometry on one four-role clock. */
  export function toastOfFour(props: Timing & {
    first: Omit<Five, keyof Timing>; second: Omit<Five, keyof Timing>;
  }): readonly Play[] {
    const first = toast({ ...props, ...props.first });
    const second = toast({ ...props, ...props.second });
    const rows = [...props.first.participants, ...props.second.participants];
    const names = ["host", "guest", "third", "fourth"] as const;
    const participants = rows.map(({ performer, action }, index) => ({ performer, action, role: names[index]! }));
    return [...first, ...second].map((play, index) =>
      contactPlay("toastOfFour", props, play.binding!.groups!.contact!, "meet", "rebound",
        { role: names[index]!, participants }));
  }

  export interface IDuet extends Timing {
    first: Actor;
    second: Actor;
    /** Authored live approach reaction delay in seconds when tracking a moving partner. */
    delay?: number;
  }

  /** Both partners reach across the upper and lower back. */
  export function hug(props: IDuet): Pair {
    return embrace(props, "hug");
  }

  /** Each right palm rests on the opposite left shoulder. */
  export function shoulderClasp(props: IDuet): Pair {
    return embrace(props, "shoulderClasp");
  }

  function embrace(props: IDuet, name: "hug" | "shoulderClasp"): Pair {
    const participants = [{ ...props.first, role: "first" }, { ...props.second, role: "second" }];
    const delay = props.delay === undefined ? {} : { delay: props.delay };
    function rolePlay(role: string, entity: string): Play {
      const right: Touch.IHand = {
        side: "right", surface: "palm", ...delay,
        target: { type: "site", entity, site: name === "hug" ? "upperBack" : "shoulderLeft" },
      };
      const left: Touch.IHand = {
        side: "left", surface: "palm", ...delay, target: { type: "site", entity, site: "lowerBack" },
      };
      const reach = Touch.touch({ ...props, hands: name === "hug" ? [right, left] : [right] });
      return contactPlay(name, props, reach.binding!.groups!.contact!, "ready", "relax", { role, participants });
    }
    return [rolePlay("first", props.second.performer), rolePlay("second", props.first.performer)];
  }

  /** Three synchronized fist strokes precede the reveal. */
  export function rockPaperScissors(props: IDuet & {
    strokes: readonly [IAutoMovieMotionHumanRepeat.IStroke, IAutoMovieMotionHumanRepeat.IStroke];
  }): Pair {
    const participants = [{ ...props.first, role: "first" }, { ...props.second, role: "second" }];
    function shake(role: string, stroke: IAutoMovieMotionHumanRepeat.IStroke): Play {
      return contactPlay("rockPaperScissors", props, [
        { type: "handShape", props: { side: "right", shape: "fist", start: "start", end: "reveal" } },
        { type: "of", props: {
          stroke, count: 3, cycleSeconds: props.hold / 3, start: "shake", end: "reveal",
          effector: { type: "hand", side: "right", surface: "fist" },
        } },
      ], "shake", "reveal", { role, participants });
    }
    return [shake("first", props.strokes[0]), shake("second", props.strokes[1])];
  }

  /** Seconds from go at which the clasp reaches each authored sway extreme. */
  export interface IReversal {
    second: number;
    toward: "one" | "other";
  }

  export type IBout = IAutoMovieMotionHumanSocial.IArmWrestle & {
    first: Actor;
    second: Actor;
  } & (
    | { sway: 0; reversals: readonly [] }
    | { reversals: readonly [IReversal, ...IReversal[]] }
  );

  /** Both opponents share the table and the directed line between elbows. */
  export function armWrestle(props: IBout): Pair {
    return [armWrestleRole(props, "first"), armWrestleRole(props, "second")];
  }

  /** The arm stays planted from set until the end of the pin. */
  export function armWrestleRole(props: IBout, role: "first" | "second"): Play {
    const participants = [{ ...props.first, role: "first" }, { ...props.second, role: "second" }];
    const meeting: IAutoMovieMotionHumanMeeting.IShareArmWrestle = {
      kind: "armWrestle", over: props.table, surface: props.surface,
      elbows: { first: props.pads?.one ?? props.surface, second: props.pads?.other ?? props.surface },
      roles: participants.map((row) => ({ name: row.role, subject: row.performer, side: "right" })),
    };
    const palm = { type: "meeting", meeting, role } as const;
    const first = { ...palm, role: "first", contact: "elbow" } as const;
    const second = { ...palm, role: "second", contact: "elbow" } as const;
    const { approach, ready, struggle, press, hold, recover } = props.timing;
    const phases: IAutoMovieMotionHumanPhases.IPhase<string>[] = [
      { name: "approach", length: approach, event: false },
      { name: "set", length: ready, fixed: true },
    ];
    const stages: IAutoMovieMotionHumanReach.IStage<string>[] = [reach("set", palm, "go")];
    let previous = 0;
    let phase = "go";
    for (const [i, reversal] of props.reversals.entries()) {
      phases.push({ name: phase, length: reversal.second - previous, fixed: true });
      phase = "sway" + (i + 1);
      stages.push(reach(phase, turn(reversal.toward === "one" ? -props.sway : props.sway)));
      previous = reversal.second;
    }
    phases.push(
      { name: phase, length: struggle - previous, fixed: true },
      { name: "turn", length: press, fixed: true },
      { name: "pin", length: hold, fixed: true },
      { name: "relax", length: recover, fixed: true },
    );
    stages.push(reach("turn", palm),
      reach("pin", turn(props.winner === "one" ? -props.pin : props.pin), "relax"));
    return contactSequence("armWrestle", { phases }, [
      { type: "reachArm", props: {
        side: "right", back: "end", stages,
        brace: {
          start: "set", end: "relax",
          goal: {
            effector: { type: "elbow", side: "right" },
            target: role === "first" ? first : second, align: "frame",
          },
        },
      } },
      Meeting.clasp({
        partner: role === "first" ? props.second.performer : props.first.performer,
        side: "right", start: "set", end: "relax",
      }),
    ], "set", { role, participants });

    function turn(degrees: number): IAutoMovieMotionFrameTarget {
      return { type: "turn", of: palm, from: first, to: second, degrees };
    }

    function reach(start: string, target: IAutoMovieMotionFrameTarget, end?: string):
      IAutoMovieMotionHumanReach.IStage<string> {
      return {
        type: "goal", start, ...(end === undefined ? {} : { end }), touch: true,
        goal: { effector: { type: "hand", side: "right", surface: "palm" }, target, align: "frame" },
      };
    }
  }

  /** Pump the shared clasp without prescribing the thumb contest. */
  export function thumbWrestle(props: IDuet & { width: number; amplitude: number; count: number; pumpSeconds: number }): Pair {
    const participants = [{ ...props.first, role: "first" }, { ...props.second, role: "second" }];
    const meeting = Meeting.share({
      kind: "handshake", width: props.width, dwell: props.hold,
      placement: { height: "waist", facing: "medial" },
      roles: participants.map((row) => ({ name: row.role, subject: row.performer, side: "right" })),
    });
    function pump(role: string, partner: string): Play {
      return contactSequence("thumbWrestle", {
        phases: [
          { name: "approach", length: props.approach, event: false, fixed: true },
          { name: "clasp", length: props.pumpSeconds, fixed: true },
          { name: "shakeEnd", length: props.hold - props.pumpSeconds, still: true, fixed: true },
          { name: "release", length: props.withdraw, fixed: true },
        ],
      }, [
        { type: "reachArm", props: {
          side: "right", back: "end", stages: [{
            type: "goal", start: "clasp", end: "release", touch: true,
            goal: {
              effector: { type: "hand", side: "right", surface: "palm" },
              target: meeting.frames[role]!, align: "frame",
            },
          }],
        } },
        Meeting.clasp({ partner, side: "right", start: "clasp", end: "release" }),
        { type: "of", props: {
          stroke: { type: "meeting", meeting, amplitude: props.amplitude },
          effector: { type: "hand", side: "right", surface: "palm" },
          count: props.count, cycleSeconds: props.pumpSeconds / props.count, start: "clasp", end: "shakeEnd",
        } },
      ], "clasp", { role, participants });
    }
    return [pump("first", props.second.performer), pump("second", props.first.performer)];
  }

  /** Each bearer and the borne person read the same load keys. */
  export function carry(props: Group.ICarry): readonly Play[] {
    return [
      Group.bearing(props, "bearer"), Group.borne(props),
      ...(props.partners.second === undefined ? [] : [Group.bearing(props, "second")]),
    ];
  }

  export interface IHelp extends Timing {
    helper: Actor;
    helped: Actor;
    side: AutoMovieHumanSide;
    /** Each support sequence spans start, clasp, standing and end. */
    support: Record<"helper" | "helped", IAutoMovieMotionHumanPartSupport<string>["props"]>;
  }

  /** Both performers keep the clasp through the transition to standing. */
  export function helpUp(props: IHelp): Pair {
    const participants = [{ ...props.helper, role: "helper" }, { ...props.helped, role: "helped" }];
    function rise(role: "helper" | "helped", partner: string): Play {
      const { side } = props;
      return contactPlay("helpUp", props, [
        { type: "support", props: props.support[role] },
        { type: "gripOn", props: {
          side, start: "start", time: "clasp", release: "standing", back: "end",
          target: { type: "site", entity: partner, site: side === "left" ? "palmLeft" : "palmRight" },
        } },
      ], "clasp", "standing", { role, participants });
    }
    return [rise("helper", props.helped.performer), rise("helped", props.helper.performer)];
  }

  export interface IWalk extends Timing {
    helped: Actor;
    helper: Actor;
    second: Actor;
    route: IAutoMovieMotionHumanBase.IRoute;
    /** The shoulder, wrist and back sites are supplied by the cast. */
    sites: Record<"helper" | "second", { shoulder: string; wrist: string; back: string }>;
  }

  /** The helped person leads both helpers on one clock. */
  export function supportWalk(props: IWalk): readonly [Play, Play, Play] {
    return [supportedWalk(props), supportingWalk(props, "helper"), supportingWalk(props, "second")];
  }

  /** Rest each arm on a separate helper while walking on the entered support. */
  export function supportedWalk(props: IWalk): Play {
    return walk(props, "helped");
  }

  /** Follow the helped person's steps, gripping the wrist and supporting the back. */
  export function supportingWalk(props: IWalk, role: "helper" | "second"): Play {
    return walk(props, role);
  }

  function walk(props: IWalk, role: "helper" | "second" | "helped"): Play {
    const participants = [
      { ...props.helped, role: "helped" }, { ...props.helper, role: "helper" }, { ...props.second, role: "second" },
    ];
    const parts: Operand[] = [];
    if (role === "helped") {
      parts.push(AutoMovieMotionHumanBase.travel({ ...props.route, start: "walk", end: "release" }));
      for (const helper of ["helper", "second"] as const) {
        const partner = props[helper].performer;
        parts.push({ type: "meetingLink", props: {
          role: "lead", partner, start: "walk", end: "release", holds: [{
            kind: "bear", effector: { type: "forearm", side: helper === "helper" ? "left" : "right" },
            on: { type: "site", entity: partner, site: props.sites[helper].shoulder },
          }],
        } });
      }
    } else {
      const entity = props.helped.performer;
      const side = role === "helper" ? "left" : "right";
      parts.push({ type: "meetingLink", props: {
        role: "follow", partner: entity, anchor: props.helped.action, start: "walk", end: "release",
        holds: [
          { kind: "grip", effector: { type: "hand", side, surface: "grip" },
            on: { type: "site", entity, site: props.sites[role].wrist } },
          { kind: "bear", effector: { type: "hand", side: side === "left" ? "right" : "left", surface: "palm" },
            on: { type: "site", entity, site: props.sites[role].back } },
        ],
      } });
    }
    return contactPlay("supportWalk", props, parts, "walk", "release", { role, participants });
  }

  /** Cast two independent blocking choices against the same stage cue. */
  export function grappling(props: IDuet & {
    blocking: Record<"initiator" | "responder", Pick<Grappling.ICue, "blocking" | "contact">>;
  }): Pair {
    const participants = [{ ...props.first, role: "initiator" }, { ...props.second, role: "responder" }];
    return [
      Grappling.grapple({ ...props, ...props.blocking.initiator, participants, role: "initiator" }),
      Grappling.grapple({ ...props, ...props.blocking.responder, participants, role: "responder" }),
    ];
  }
}
