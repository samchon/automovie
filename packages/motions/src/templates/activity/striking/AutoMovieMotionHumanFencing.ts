import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanSword,
  IAutoMovieMotionHumanSwordGuard,
  IAutoMovieMotionHumanWeapon,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanWeapon } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanWeapon";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanHousehold } from "../../everyday/household/AutoMovieMotionHumanHousehold";
import { AutoMovieMotionHumanLocomotion } from "../../locomotion/walking/AutoMovieMotionHumanLocomotion";

/** A weapon stays in its entered grip until explicitly dropped. */
export namespace AutoMovieMotionHumanFencing {
  export type IPlay = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;

  export interface IArmedTravel extends AutoMovieMotionHumanLocomotion.ITravel {
    prop: string;
    side: AutoMovieHumanSide;
  }

  /** Keep the weapon on the travelling hand through waits and stops. */
  export function armedTravel({ prop, side, ...route }: IArmedTravel): IPlay {
    const travel: IPlay = AutoMovieMotionHumanLocomotion.travel(route);
    return {
      name: "armedTravel",
      law: {
        ...travel.law,
        parts: [...travel.law.parts, { type: "inputs", name: "weapon", over: ["base"] }],
      },
      binding: {
        ...travel.binding,
        groups: {
          ...travel.binding?.groups,
          weapon: [AutoMovieMotionHumanCustody.prepareCarry({
            prop, sides: [side], start: "start", end: "end",
          })],
        },
      },
    };
  }

  /** Release with the weapon's entered motion at dropped. */
  export function dropWeapon(props: AutoMovieMotionHumanHousehold.IDropObject): IPlay {
    return { ...AutoMovieMotionHumanHousehold.dropObject(props), name: "dropWeapon" };
  }

  export interface IGuard {
    blade: string;
    side: AutoMovieHumanSide;
    guard: IAutoMovieMotionHumanSwordGuard.Guard;
    /** Blade shoulder frame, +Y toward the point and +Z toward the true edge. */
    goal: IAutoMovieMotionFrameTarget;
    /** Seconds to stroke and seconds in guard. */
    raise: number;
    hold: number;
    support?: IAutoMovieMotionHumanCustody.ISupport<"stroke" | "end">;
  }

  /** Carry the blade origin to the authored guard without changing grips. */
  export function guard({ blade, side, guard, goal, raise, hold, support }: IGuard): IPlay {
    return {
      name: "guard",
      law: {
        type: "human", timing: { type: "input" },
        base: AutoMovieMotionHumanBase.entered({ require: { held: [{ prop: blade, side }] } }),
        parts: [{ type: "inputs", name: "weapon", over: ["base"] }],
        policy: { decisive: "stroke" },
      },
      binding: {
        timing: {
          phases: [
            { name: "raise", length: raise, fixed: true, event: false },
            { name: "stroke", length: hold, fixed: true, still: true },
          ],
          names: { stroke: guard },
        },
        groups: { weapon: [AutoMovieMotionHumanCustody.move({
          prop: blade, lead: side, frame: { type: "root" },
          path: [{ time: "stroke", pose: goal }, { time: "end", pose: goal }],
          ...(support === undefined ? {} : { support }),
        })] },
      },
    };
  }

  /** Author the target frame, contact speed in m/s and phase lengths in seconds. */
  export interface IAttack extends Omit<IAutoMovieMotionHumanWeapon.IStrike,
    "limb" | "effector" | "start" | "time" | "end" | "peak" | "speed" | "through" | "taken"
    | "windup" | "swing" | "windupTime" | "throughTime"> {
    blade?: string;
    /** The handle that defines the working line. Defaults to grip. */
    handle?: string;
    side: AutoMovieHumanSide;
    speed: number;
    through: IAutoMovieVector3;
    delivery: number;
    /** Travel in metres after contact and time to the turn in seconds. */
    follow: number;
    followSeconds: number;
    recovery: number;
    taken?: never;
    footwork?: IAutoMovieMotionHumanOperand;
  }

  export interface IThrust extends IAttack {
    tip?: string;
  }

  /** The target is the staged parry contact. The opposing blade takes over there. */
  export interface ITaken extends Omit<IThrust, "outcome" | "follow" | "followSeconds" | "recovery" | "taken"> {
    blade: string;
    taken: true;
    recovery?: never;
    outcome: { type: "land" };
    follow: 0;
    followSeconds: 0;
  }

  /** The windup and target-local direction stage the named cut line. */
  export interface ILine {
    from: IAutoMovieMotionHumanSword.Line;
    edge?: string;
    swing: number;
    windup: { target: IAutoMovieMotionFrameTarget };
    /** Seconds to the start of delivery from the entered hold. */
    windupSeconds: number;
  }

  export interface ICut extends IThrust, ILine {}

  export interface ITakenCut extends ITaken, ILine {}

  /** Drive the edge through the target from the chosen windup. */
  export function cut({ edge = "edge", tip = "point", from, windupSeconds, windup, swing, ...attack }: ICut | ITakenCut): IPlay {
    return stroke("cut", attack, tip, from, { edge, windupSeconds, windup, swing });
  }

  /** Drive the point along the authored line. */
  export function thrust({ tip = "point", ...attack }: IThrust | ITaken): IPlay {
    return stroke("thrust", attack, tip, "thrust");
  }

  function stroke(
    name: string, attack: IAttack | ITaken, tip: string, line: string, cut?: Omit<ILine, "from">,
  ): IPlay {
    const { blade, side, delivery, followSeconds, recovery, footwork, handle = "grip", ...drive } = attack;
    const edge: string | undefined = cut?.edge;
    return {
      name,
      law: {
        type: "human", timing: { type: "input" },
        base: footwork === undefined
          ? AutoMovieMotionHumanBase.entered(blade === undefined ? {} : { require: { held: [{ prop: blade, side }] } })
          : { type: "input", name: "feet", operation: footwork.type },
        parts: [{ type: "inputs", name: "weapon", over: ["base"] }],
        policy: { decisive: "stroke" },
      },
      binding: {
        timing: {
          phases: [
            ...(cut === undefined ? [] : [{ name: "prepare", length: cut.windupSeconds, fixed: true }]),
            { name: "strokeStart", length: delivery, fixed: true },
            { name: "stroke", length: followSeconds, fixed: true },
            { name: "strokeEnd", length: attack.taken ? 0 : attack.recovery, fixed: true },
          ],
          names: { strokeStart: line, strokeEnd: "relax" },
        },
        ...(footwork === undefined ? {} : { operands: { feet: footwork } }),
        groups: { weapon: [
          ...(blade === undefined ? [] : [AutoMovieMotionHumanCustody.tool({
            prop: blade, side, tip, from: handle, ...(edge === undefined ? {} : { edge }),
          })]),
          AutoMovieMotionHumanWeapon.strike({
            ...drive, limb: side === "left" ? "leftArm" : "rightArm",
            effector: blade === undefined
              ? { type: "hand", side, surface: "fist" }
              : { type: "held", prop: blade, site: edge ?? tip },
            start: "start", time: "stroke",
            ...(cut === undefined ? {} : { windupTime: "strokeStart", windup: cut.windup, swing: cut.swing }),
            ...(drive.follow === 0 ? {} : { throughTime: "strokeEnd", braking: drive.braking ?? ("rational" as const) }),
            ...(recovery === undefined ? {} : { end: "end" }),
          }),
        ] },
      },
    };
  }
}
