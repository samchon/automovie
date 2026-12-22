import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanCloseStrike,
  IAutoMovieMotionHumanDefend,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanFlightCourse,
  IAutoMovieMotionHumanFootStrike,
  IAutoMovieMotionHumanKick,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartEntered,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPunch,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanWeapon,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody as Custody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanStep as Step } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanGuard as Guard } from "../../../primitives/human/authoring/gesture/AutoMovieMotionHumanGuard";
import { AutoMovieMotionHumanWeapon as Weapon } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanWeapon";
import { AutoMovieMotionHumanBase as Base } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFlight as Flight } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanReach as Reach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanFencing as Fencing } from "./AutoMovieMotionHumanFencing";

/** Fighting stance, stage fencing and unarmed strikes. */
export namespace AutoMovieMotionHumanStrike {
  type Operand = IAutoMovieMotionHumanOperand;
  type Stance = Operand | IAutoMovieMotionHumanPartEntered;
  type Timing = IAutoMovieMotionHumanPhases.ISequence<string, string>;
  type Target = IAutoMovieMotionFrameTarget;
  type Role = "lead" | "rear";

  function movement(
    name: string, timing: Timing, decisive: string, base: Stance, layers: readonly Operand[],
  ): IAutoMovieMotionHumanPlay {
    return {
      name,
      law: {
        type: "human", timing: { type: "input" },
        base: base.type === "entered" ? base : { type: "input", operation: base.type, name: "stance" },
        parts: [{ type: "inputs", name: "layers", over: ["base"] }],
        policy: { decisive },
      },
      binding: {
        timing, groups: { layers },
        ...(base.type === "entered" ? {} : { operands: { stance: base } }),
      },
    };
  }

  /** Seconds on either foot, between footfalls and after the second landing. */
  export interface IBladeFootwork {
    first: AutoMovieHumanSide;
    firstGoal: Target;
    followGoal: Target;
    lift: number;
    firstSeconds: number;
    between: number;
    followSeconds: number;
    hold: number;
    propCue: "firstLift" | "firstSettle" | "followLift" | "followSettle";
    trunk: Extract<Operand, { type: "trunkLean" }>;
  }

  /** Move the leading foot and bring the other foot after it. */
  export function stageBladeFootwork(p: IBladeFootwork): IAutoMovieMotionHumanPlay {
    return movement("stageBladeFootwork", {
      phases: [
        { name: "firstLift", length: p.firstSeconds, fixed: true },
        { name: "firstSettle", length: p.between, fixed: true },
        { name: "followLift", length: p.followSeconds, fixed: true },
        { name: "followSettle", length: p.hold, fixed: true },
      ],
      names: { [p.propCue]: "propCue" },
    }, "propCue", Base.footwork({
      start: "start", end: "end", lift: p.lift,
      steps: [
        { side: p.first, target: p.firstGoal, point: "sole", leave: "firstLift", time: "firstSettle" },
        { side: p.first === "left" ? "right" : "left", target: p.followGoal, point: "sole",
          leave: "followLift", time: "followSettle" },
      ],
    }), [p.trunk]);
  }

  /** Hold the middle guard on the opponent's line. */
  export function enGarde(props: Omit<Fencing.IGuard, "guard">): IAutoMovieMotionHumanPlay {
    return { ...Fencing.guard({ ...props, guard: "middle" }), name: "enGarde" };
  }

  /** Descend along the target's negative Y axis. */
  export function cut(props: Omit<Fencing.ICut, "from" | "through">): IAutoMovieMotionHumanPlay {
    return Fencing.cut({ ...props, from: "above", through: { x: 0, y: -1, z: 0 } });
  }

  export interface ILunge extends Omit<Fencing.IThrust, "footwork"> {
    lead: AutoMovieHumanSide;
    /** Forward travel of the lead foot in metres. */
    travel: number;
  }

  /** Land with the point and return over the same stance. */
  export function lunge({ lead, travel, ...attack }: ILunge): IAutoMovieMotionHumanPlay {
    return {
      ...Fencing.thrust({ ...attack, footwork: Step.lunge({
        side: lead, travel, start: "strokeStart", time: "stroke", back: "end",
      }) }),
      name: "lunge",
    };
  }

  /** Thrust from the entered parry. */
  export function riposte(props: Fencing.IThrust): IAutoMovieMotionHumanPlay {
    return { ...Fencing.thrust(props), name: "riposte" };
  }

  export interface IBlade {
    blade: string;
    side: AutoMovieHumanSide;
    axis: IAutoMovieMotionHumanEffector.IAxis;
    /** Share of the working line from the grip to the tip. */
    along: number;
  }

  export interface IMeeting {
    against: IAutoMovieMotionPerformance.IActionKey;
    share: number;
  }

  export interface IParry extends IBlade {
    /** A drill uses a fixed line. A partner supplies the moving blade. */
    line: Target | IMeeting;
    approach: IAutoMovieMotionHumanPhases.Length;
    hold: number;
  }

  function meet(
    name: string, p: IBlade, line: Target | IMeeting, timing: Timing,
    takenBy?: IAutoMovieMotionPerformance.IActionKey,
  ): IAutoMovieMotionHumanPlay {
    const target: Target = "type" in line ? line : { type: "against", part: "wielded", ...line };
    return movement(name, timing, "stroke",
      Base.entered({ require: { held: [{
        prop: p.blade, side: p.side, ...(takenBy === undefined ? {} : { takenBy }),
      }] } }), [
        Custody.tool({
          prop: p.blade, side: p.side, from: p.axis.from, tip: p.axis.to,
          ...(p.axis.edge === undefined ? {} : { edge: p.axis.edge }),
        }),
        Reach.arm({
          side: p.side, start: "start",
          stages: [{
            type: "goal", start: "stroke", end: "end",
            goal: {
              effector: { type: "held", prop: p.blade, axis: p.axis, along: p.along },
              target, align: "frame", track: "live",
            },
          }],
        }),
      ]);
  }

  /** Close a line and hold it for the authored interval. */
  export function parry(p: IParry): IAutoMovieMotionHumanPlay {
    return meet("parry", p, p.line, { phases: [
      { name: "strokeStart", length: p.approach, fixed: true },
      { name: "stroke", length: p.hold, fixed: true },
    ] });
  }

  /** Keep the blade on the parry for the full stated bind. */
  export function bind(p: IParry): IAutoMovieMotionHumanPlay {
    return { ...parry(p), name: "bind" };
  }

  export interface ITaken extends IBlade, IMeeting {
    until: IAutoMovieMotionPerformance.IActionKey;
  }

  /** Follow the blade that stopped the attack until the freeing action ends. */
  export function taken({ against, share, until, ...blade }: ITaken): IAutoMovieMotionHumanPlay {
    return meet("taken", blade, { against, share }, { phases: [
      { name: "stroke", length: { type: "until", against: until, event: "end" }, fixed: true },
    ] }, against);
  }

  type Gloves = Guard.IHold<string>["targets"];

  export interface IGuard extends Omit<Guard.ITake<string>, "start" | "time" | "end" | "holdEnd"> {
    gloves: Gloves;
    rearSeconds: number;
    leadSeconds: number;
    hold: number;
  }

  /** Set the rear foot before the lead, then hold both gloves up. */
  export function guard({ gloves, rearSeconds, leadSeconds, hold, ...stance }: IGuard): IAutoMovieMotionHumanPlay {
    const [feet, ...torso] = Guard.take({
      ...stance, start: "start", time: "rearSet", end: "set", holdEnd: "end",
    });
    return movement("guard", { phases: [
      { name: "startStep", length: rearSeconds, fixed: true },
      { name: "rearSet", length: leadSeconds, fixed: true },
      { name: "set", length: hold, fixed: true },
    ] }, "set", feet!, [...torso, Guard.hold({
      targets: gloves, start: "start", ready: "set", end: "end",
      ...(stance.lead === undefined ? {} : { lead: stance.lead }),
    })]);
  }

  export interface IStep {
    timing: Timing;
    feet: Omit<IAutoMovieMotionHumanBase.IFootwork<string>, "phases" | "start" | "end">;
    gloves: Gloves;
    lead?: AutoMovieHumanSide;
  }

  /** Keep the gloves up through the authored footfalls up to set and recovery. */
  export function step({ timing, feet, gloves, lead }: IStep): IAutoMovieMotionHumanPlay {
    return movement("step", timing, "set", Base.footwork({ ...feet, start: "start", end: "end" }), [
      Guard.hold({ targets: gloves, start: "start", end: "end", ...(lead === undefined ? {} : { lead }) }),
    ]);
  }

  export interface IDefend extends IAutoMovieMotionHumanWeapon.IDefend {
    kind: IAutoMovieMotionHumanDefend.Kind;
    /** Movements on read, set, contact, release and recovered. */
    response: readonly [Operand, ...Operand[]];
  }

  /** Answer a placed attack on its reaction clock. */
  export function defend({ kind, response, ...clock }: IDefend): IAutoMovieMotionHumanPlay {
    return movement("defend", {
      ...Weapon.defend(clock), names: { set: kind, end: "recovered" },
    }, "contact", Base.entered(), response);
  }

  /** Stage the windup, bend and travel direction in the target frame. */
  export interface IBlow extends Omit<IAutoMovieMotionHumanWeapon.IStrike,
    "limb" | "effector" | "start" | "time" | "end" | "peak" | "speed" | "through" | "windup" | "taken"
    | "throughTime" | "windupTime"> {
    speed: number;
    through: IAutoMovieVector3;
    windup: IAutoMovieMotionHumanReach.IWindup;
    /** Fix the lead for a staged stance. Otherwise read it at entry. */
    lead?: AutoMovieHumanSide;
    /** Seconds to chamber, from chamber to impact, through the target and back to guard. */
    preparation: number;
    delivery: number;
    /** Double support after the chamber, included in delivery. */
    transfer?: number;
    followSeconds: number;
    recovery: number;
    /** Travel past contact in metres. Set both follow values to zero for a stop. */
    follow: number;
    /** Support, turn or clinch on launch, chamber, impact and recovered. */
    body: Stance;
    layers?: readonly Operand[];
  }

  export interface IHandBlow extends IBlow {
    gloves: Gloves;
    bend: IAutoMovieMotionHumanReach.IElbow;
  }

  export interface IPunch extends IHandBlow {
    technique: IAutoMovieMotionHumanPunch.Technique;
    hand: Role;
  }

  export interface IClose extends IBlow {
    technique: IAutoMovieMotionHumanCloseStrike.Technique;
    arm: Role;
  }

  export interface IKick extends IBlow {
    technique: IAutoMovieMotionHumanKick.Technique;
    leg: Role;
  }

  export interface IFootStrike extends IBlow {
    technique: IAutoMovieMotionHumanFootStrike.Technique;
    leg: Role;
  }

  export interface IKnee extends IBlow {
    leg: Role;
  }

  type Surface = "fist" | "handBack" | "palm" | "elbow" | "forehead" | "knee" | "shin" | "heel" | "sole" | "ball";

  function blow(name: string, p: IBlow, role: Role, surface: Surface, technique: string): IAutoMovieMotionHumanPlay {
    const { body, layers = [], preparation, delivery, transfer, followSeconds, recovery, lead, ...drive } = p;
    const clock = {
      start: "launch", windupTime: "chamber", time: "impact", end: "end",
      ...(drive.follow === 0 ? {} : { throughTime: "through" }),
    };
    function strike(side: AutoMovieHumanSide, point: Exclude<Surface, "forehead">): Operand {
      const leg: boolean = point === "knee" || point === "shin" ||
        point === "heel" || point === "sole" || point === "ball";
      const effector: IAutoMovieMotionHumanEffector =
        point === "elbow" || point === "knee" || point === "shin"
          ? { type: point, side }
          : point === "heel" || point === "sole" || point === "ball"
            ? { type: "foot", side, point }
            : { type: "hand", side, surface: point };
      return Weapon.strike({
        ...drive, ...clock, effector,
        limb: leg ? (side === "left" ? "leftLeg" : "rightLeg") : (side === "left" ? "leftArm" : "rightArm"),
      });
    }
    const deliveryPart: Operand = surface === "forehead"
      ? Weapon.strike({ ...drive, ...clock, effector: { type: "head", point: "forehead" } })
      : lead === undefined
        ? { type: "sided", by: Guard.stance(role), left: strike("left", surface), right: strike("right", surface) }
        : strike(role === "lead" ? lead : lead === "left" ? "right" : "left", surface);
    return movement(name, {
      phases: [
        { name: "launch", length: preparation, fixed: true },
        { name: "chamber", length: transfer ?? delivery, fixed: true },
        ...(transfer === undefined ? [] : [{
          name: "rearLift", fixed: true, event: false,
          length: { type: "split", of: delivery, lead: transfer, exact: true, take: "rest" },
        } as const]),
        { name: "impact", length: followSeconds, fixed: true },
        { name: "through", length: recovery, fixed: true },
      ],
      names: { chamber: technique, end: "recovered" },
    }, "impact", body, [...layers, deliveryPart]);
  }

  /** Keep the other glove at the guard as the striking hand returns. */
  export function punch({ technique, hand, gloves, ...p }: IPunch): IAutoMovieMotionHumanPlay {
    return blow("punch", {
      ...p,
      layers: [...(p.layers ?? []), Guard.hold({
        start: "start", end: "end", hand: hand === "lead" ? "rear" : "lead", targets: gloves,
        ...(p.lead === undefined ? {} : { lead: p.lead }),
      })],
    }, hand, technique === "palmHeel" ? "palm" : technique === "backfist" ? "handBack" : "fist", technique);
  }

  /** Use the forehead, back of the hand or elbow at close range. */
  export function closeStrike({ technique, arm, ...p }: IClose): IAutoMovieMotionHumanPlay {
    return blow("closeStrike", p, arm, technique === "headbutt" ? "forehead"
      : technique === "spinningBackfist" ? "handBack" : "elbow", technique);
  }

  export function knee({ leg, ...p }: IKnee): IAutoMovieMotionHumanPlay {
    return blow("knee", p, leg, "knee", "knee");
  }

  export function kick({ leg, technique, ...p }: IKick): IAutoMovieMotionHumanPlay {
    return blow("kick", p, leg, technique === "round" ? "shin" : "ball", technique);
  }

  export function footStrike({ leg, technique, ...p }: IFootStrike): IAutoMovieMotionHumanPlay {
    return blow("footStrike", p, leg,
      technique === "crescent" || technique === "stomp" || technique === "sweep" ? "sole" : "heel", technique);
  }

  export function jab(props: IHandBlow): IAutoMovieMotionHumanPlay {
    return { ...punch({ ...props, hand: "lead", technique: "straight" }), name: "jab" };
  }

  export function cross(props: IHandBlow): IAutoMovieMotionHumanPlay {
    return { ...punch({ ...props, hand: "rear", technique: "straight" }), name: "cross" };
  }

  export function leadHook(props: IHandBlow): IAutoMovieMotionHumanPlay {
    return { ...punch({ ...props, hand: "lead", technique: "hook" }), name: "leadHook" };
  }

  export function rearHook(props: IHandBlow): IAutoMovieMotionHumanPlay {
    return { ...punch({ ...props, hand: "rear", technique: "hook" }), name: "rearHook" };
  }

  export function leadUppercut(props: IHandBlow): IAutoMovieMotionHumanPlay {
    return { ...punch({ ...props, hand: "lead", technique: "uppercut" }), name: "leadUppercut" };
  }

  export function rearUppercut(props: IHandBlow): IAutoMovieMotionHumanPlay {
    return { ...punch({ ...props, hand: "rear", technique: "uppercut" }), name: "rearUppercut" };
  }

  export function chainPunch(props: IHandBlow): IAutoMovieMotionHumanPlay {
    return { ...punch({ ...props, hand: "lead", technique: "verticalFist" }), name: "chainPunch" };
  }

  export function rearChainPunch(props: IHandBlow): IAutoMovieMotionHumanPlay {
    return { ...punch({ ...props, hand: "rear", technique: "verticalFist" }), name: "rearChainPunch" };
  }

  export function backfist(props: IHandBlow): IAutoMovieMotionHumanPlay {
    return { ...punch({ ...props, hand: "lead", technique: "backfist" }), name: "backfist" };
  }

  export function hammerfist(props: IHandBlow): IAutoMovieMotionHumanPlay {
    return { ...punch({ ...props, hand: "rear", technique: "hammerfist" }), name: "hammerfist" };
  }

  export function palmHeel(props: IHandBlow): IAutoMovieMotionHumanPlay {
    return { ...punch({ ...props, hand: "rear", technique: "palmHeel" }), name: "palmHeel" };
  }

  export function horizontalElbow(props: IBlow): IAutoMovieMotionHumanPlay {
    return { ...closeStrike({ ...props, arm: "rear", technique: "horizontalElbow" }), name: "horizontalElbow" };
  }

  export function risingElbow(props: IBlow): IAutoMovieMotionHumanPlay {
    return { ...closeStrike({ ...props, arm: "rear", technique: "risingElbow" }), name: "risingElbow" };
  }

  export function descendingElbow(props: IBlow): IAutoMovieMotionHumanPlay {
    return { ...closeStrike({ ...props, arm: "rear", technique: "descendingElbow" }), name: "descendingElbow" };
  }

  /** The supporting foot and its pivot stay with the authored contact windows. */
  export interface ISpin extends Omit<IBlow, "body"> {
    contacts: readonly IAutoMovieMotionHumanBase.ISupportContact<string>[];
    turn: "left" | "right";
  }

  /** Face away at chamber and complete a full turn at impact. */
  function spinning({ contacts, turn, ...p }: ISpin): IBlow {
    return {
      ...p,
      body: Base.support({
        contacts, balance: "free", ends: "standing",
        keys: [
          { time: "chamber", posture: { trunk: { yaw: turn === "left" ? 180 : -180 } } },
          { time: "impact", posture: { trunk: { yaw: turn === "left" ? 360 : -360 } } },
        ],
      }),
    };
  }

  export function spinningElbow(props: ISpin): IAutoMovieMotionHumanPlay {
    return { ...closeStrike({ ...spinning(props), arm: "rear", technique: "spinningElbow" }), name: "spinningElbow" };
  }

  export function spinningBackfist(props: ISpin): IAutoMovieMotionHumanPlay {
    return { ...closeStrike({ ...spinning(props), arm: "rear", technique: "spinningBackfist" }), name: "spinningBackfist" };
  }

  export function headbutt(props: IBlow): IAutoMovieMotionHumanPlay {
    return { ...closeStrike({ ...props, arm: "rear", technique: "headbutt" }), name: "headbutt" };
  }

  export function sideKick(props: IBlow): IAutoMovieMotionHumanPlay {
    return { ...footStrike({ ...props, leg: "lead", technique: "side" }), name: "sideKick" };
  }

  export function backKick(props: IBlow): IAutoMovieMotionHumanPlay {
    return { ...footStrike({ ...props, leg: "rear", technique: "back" }), name: "backKick" };
  }

  export function hookKick(props: IBlow): IAutoMovieMotionHumanPlay {
    return { ...footStrike({ ...props, leg: "lead", technique: "hook" }), name: "hookKick" };
  }

  export function crescentKick(props: IBlow): IAutoMovieMotionHumanPlay {
    return { ...footStrike({ ...props, leg: "rear", technique: "crescent" }), name: "crescentKick" };
  }

  export function meiaLuaDeFrente(props: IBlow): IAutoMovieMotionHumanPlay {
    return { ...footStrike({ ...props, leg: "rear", technique: "crescent" }), name: "meiaLuaDeFrente" };
  }

  export function armada(props: ISpin): IAutoMovieMotionHumanPlay {
    return { ...spinningHookKick(props), name: "armada" };
  }

  export function axeKick(props: IBlow): IAutoMovieMotionHumanPlay {
    return { ...footStrike({ ...props, leg: "rear", technique: "axe" }), name: "axeKick" };
  }

  export function stomp(props: IBlow): IAutoMovieMotionHumanPlay {
    return { ...footStrike({ ...props, leg: "rear", technique: "stomp" }), name: "stomp" };
  }

  export function legSweep(props: IBlow): IAutoMovieMotionHumanPlay {
    return { ...footStrike({ ...props, leg: "lead", technique: "sweep" }), name: "legSweep" };
  }

  export function spinningHookKick(props: ISpin): IAutoMovieMotionHumanPlay {
    return { ...footStrike({ ...spinning(props), leg: "rear", technique: "hook" }), name: "spinningHookKick" };
  }

  export function roundKick(props: IBlow): IAutoMovieMotionHumanPlay {
    return { ...kick({ ...props, leg: "rear", technique: "round" }), name: "roundKick" };
  }

  export function switchKick(props: IBlow): IAutoMovieMotionHumanPlay {
    return { ...kick({ ...props, leg: "lead", technique: "round" }), name: "switchKick" };
  }

  export function pushKick(props: IBlow): IAutoMovieMotionHumanPlay {
    return { ...kick({ ...props, leg: "lead", technique: "push" }), name: "pushKick" };
  }

  export function teep(props: IBlow): IAutoMovieMotionHumanPlay {
    return { ...kick({ ...props, leg: "rear", technique: "push" }), name: "teep" };
  }

  export function leadKnee(props: IBlow): IAutoMovieMotionHumanPlay {
    return { ...knee({ ...props, leg: "lead" }), name: "leadKnee" };
  }

  export function rearKnee(props: IBlow): IAutoMovieMotionHumanPlay {
    return { ...knee({ ...props, leg: "rear" }), name: "rearKnee" };
  }

  export interface IJumpingSideKick
    extends Omit<IBlow, "body" | "layers" | "delivery" | "transfer" | "recovery"> {
    /** The feet that push off and take the landing. */
    feet: AutoMovieHumanSide | "both";
    /** How high the jump rises. */
    apex: NonNullable<IAutoMovieMotionHumanFlightCourse["apex"]>;
    /** Seconds to absorb the landing into a stand. */
    absorb: number;
  }

  /** Leave the floor at chamber, strike at the top of the jump and come down. */
  export function jumpingSideKick({
    feet, apex, absorb, preparation, followSeconds, lead, ...drive
  }: IJumpingSideKick): IAutoMovieMotionHumanPlay {
    const launch: IAutoMovieMotionHumanFlightCourse = { type: "course", start: "support", apex };
    const flight = Flight.arc({ start: "chamber", end: "touchdown", launch, landing: "feet" });
    function strike(side: AutoMovieHumanSide): Operand {
      return Weapon.strike({
        ...drive,
        start: "launch", windupTime: "chamber", time: "impact", end: "touchdown",
        ...(drive.follow === 0 ? {} : { throughTime: "through" }),
        effector: { type: "foot", side, point: "heel" },
        limb: side === "left" ? "leftLeg" : "rightLeg",
      });
    }
    return {
      name: "jumpingSideKick",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", operation: "flightTakeoff", name: "push" },
        parts: [
          { type: "inputs", name: "jump", over: ["base"], chained: true, as: "body" },
          { type: "inputs", name: "kick", over: ["base", "body"] },
        ],
        policy: { decisive: "impact" },
      },
      binding: {
        timing: {
          phases: [
            { name: "launch", length: preparation, fixed: true },
            { name: "chamber", length: { type: "operation", operation: flight, end: "apex" }, fixed: true },
            { name: "impact", length: followSeconds, fixed: true },
            {
              name: "through", fixed: true,
              length: {
                type: "split", of: { type: "operation", operation: flight, start: "apex" },
                lead: followSeconds, exact: true, take: "rest",
              },
            },
            { name: "touchdown", length: absorb },
          ],
          names: { chamber: "side", end: "recovered" },
        },
        operands: { push: Flight.takeoff({ start: "launch", time: "chamber", feet, launch }) },
        groups: {
          jump: [flight, Flight.land({ time: "touchdown", end: "end", feet })],
          kick: [
            lead === undefined
              ? { type: "sided", by: Guard.stance("lead"), left: strike("left"), right: strike("right") }
              : strike(lead),
          ],
        },
      },
    };
  }
}
