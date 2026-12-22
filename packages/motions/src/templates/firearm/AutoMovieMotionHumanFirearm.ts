import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieMotionHumanWeaponPresent,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanHandling } from "../interaction/handling/AutoMovieMotionHumanHandling";
import { rangedPlay } from "../../internal/play/rangedPlay";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";

const { freeArm, sight } = rangedPlay;

/** One-handed pistol actions. State carriage at the front sight and time in seconds. */
export namespace AutoMovieMotionHumanFirearm {
  export interface IPresent {
    gun: string;
    hand?: AutoMovieHumanSide;
    /** Aim, high ready or low ready, with +Y along the sights. */
    goal: IAutoMovieMotionFrameTarget;
    raise: number;
    hold: number;
  }

  export interface IFire extends Omit<IPresent, "raise" | "hold"> {
    recoil: IAutoMovieMotionFrameTarget;
    press: number;
    rise: number;
    recover: number;
    shot?: IAutoMovieMotionHumanWeaponPresent.IWieldShot;
  }

  export type IDraw = Pick<
    AutoMovieMotionHumanHandling.IPickUp,
    "prop" | "hand" | "lift" | "reach" | "gripClosed" | "liftOff" | "lifted" | "carry"
  >;

  /** Lift the grip clear of the holster by the authored height. */
  export function draw(props: IDraw): IAutoMovieMotionHumanPlay {
    return { ...AutoMovieMotionHumanHandling.pickUp({ ...props, handle: "grip" }), name: "draw" };
  }

  export function holster(props: AutoMovieMotionHumanHandling.IPutDown): IAutoMovieMotionHumanPlay {
    return { ...AutoMovieMotionHumanHandling.putDown(props), name: "holster" };
  }

  export function present(p: IPresent): IAutoMovieMotionHumanPlay {
    return rangedPlay("present", shooting(p), (hand) => ({
      decisive: "presented", yields: freeArm(hand),
      timing: { phases: [
        { name: "raise", length: p.raise, event: false },
        { name: "presented", length: p.hold, fixed: true },
      ] },
      groups: { action: [
        AutoMovieMotionHumanReach.arm({
          side: hand, stages: [sight(sights(p.gun), p.goal, "presented", "end")],
        }),
        AutoMovieMotionHumanCustody.prepareCarry({ prop: p.gun, sides: [hand], start: "start", end: "end" }),
      ] },
    }));
  }

  /** The sight stays on target through lock time. Recoil starts at launch. */
  export function fire(p: IFire): IAutoMovieMotionHumanPlay {
    const gun: IAutoMovieMotionHumanEffectorHeld = sights(p.gun);
    return rangedPlay("fire", shooting(p), (hand) => ({
      decisive: "break", yields: freeArm(hand),
      timing: { phases: [
        { name: "press", length: p.press, event: false },
        { name: "break", length: p.shot?.lock ?? 0, fixed: true },
        { name: "launch", length: p.rise },
        { name: "risen", length: p.recover },
      ] },
      groups: { action: [
        AutoMovieMotionHumanReach.arm({ side: hand, stages: [
          sight(gun, p.goal, "break", "launch"),
          sight(gun, p.recoil, "risen"),
          sight(gun, p.goal, "end"),
        ] }),
        AutoMovieMotionHumanCustody.prepareCarry({ prop: p.gun, sides: [hand], start: "start", end: "end" }),
        ...(p.shot === undefined ? [] : [AutoMovieMotionHumanCustody.loose({
          prop: p.shot.prop, time: "launch",
          line: { type: "mouth", prop: p.gun, site: "muzzle" }, speed: p.shot.speed,
        })]),
      ] },
    }));
  }

  export interface ISurrender {
    raise: number;
    hold: number;
  }

  /** Both palms stay behind the head until the hold ends. */
  export function surrender(p: ISurrender): IAutoMovieMotionHumanPlay {
    return {
      name: "surrender",
      law: {
        type: "human", timing: { type: "input" }, base: AutoMovieMotionHumanBase.entered(),
        parts: [{ type: "inputs", name: "hands", over: ["base"] }],
        policy: { decisive: "surrendered", yields: ["head"] },
      },
      binding: {
        timing: { phases: [
          { name: "raise", length: p.raise, event: false },
          { name: "surrendered", length: p.hold, fixed: true },
        ] },
        groups: { hands: (["left", "right"] as const).map((side) =>
          AutoMovieMotionHumanReach.arm({
            side, shape: "flat",
            stages: [{
              type: "goal", start: "surrendered", end: "end", touch: true,
              goal: {
                effector: { type: "hand", side },
                target: { type: "place", name: "palmSection", side, bone: "head", region: "headBack", lateral: 0.5, face: "back" }, align: "contact",
              },
            }],
          })) },
      },
    };
  }

  function sights(prop: string): IAutoMovieMotionHumanEffectorHeld {
    return { type: "held", prop, site: "frontSight", axis: { from: "sight", to: "frontSight" } };
  }

  function shooting(p: Pick<IPresent, "hand" | "gun">): AutoMovieHumanSide | IAutoMovieMotionHumanSideRule {
    return p.hand ?? { type: "holder", prop: p.gun };
  }
}
