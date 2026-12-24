import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieMotionHumanWeaponPresent,
} from "@automovie/interface";

import type { IHandPlace } from "../../internal/gesture/IHandPlace";
import { handPlace } from "../../internal/gesture/handPlace";
import { rangedPlay } from "../../internal/play/rangedPlay";
import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanHandling } from "../interaction/handling/AutoMovieMotionHumanHandling";

const { arm, freeArm, levelled, pull, sight } = rangedPlay;

/**
 * One-handed pistol actions. State where the pistol is held at its front sight, such as
 * by {@link carried}, and time in seconds.
 */
export namespace AutoMovieMotionHumanFirearm {
  export interface IPresent {
    gun: string;
    hand?: AutoMovieHumanSide;
    /** Where the front sight is held, +Y along the sights and +Z up from them. */
    goal: IAutoMovieMotionFrameTarget;
    raise: number;
    hold: number;
  }

  export interface IFire extends Omit<IPresent, "raise" | "hold"> {
    /**
     * Where the kick carries the front sight, stated as `goal` is.
     *
     * @todo Waits for an impulse on a held prop that the hand, the arm and the trunk give
     *   way to. Then the impulse of the shot replaces this place and `rise`.
     */
    recoil: IAutoMovieMotionFrameTarget;

    /** The trigger the index finger pulls; `trigger` when absent, and `null` pulls none. */
    trigger?: string | null;
    press: number;
    rise: number;
    recover: number;
    shot?: IAutoMovieMotionHumanWeaponPresent.IWieldShot;
  }

  /** A way to hold a pistol on the line from the eye to a mark. */
  export interface ICarriage {
    /** How far the front sight is from the eye toward the mark, a share of the arm. */
    readonly along: number;

    /** How far it is above that line, a share of the arm; negative below. */
    readonly above: number;

    /** Degrees the muzzle rises from that line; negative sinks. */
    readonly rise: number;
  }

  /** Ways to hold a pistol, `recoil` at the top of its kick. Authored choices. */
  export const CARRIAGES = {
    aim: { along: 0.92, above: 0, rise: 0 },
    highReady: { along: 0.5, above: -0.42, rise: 45 },
    lowReady: { along: 0.42, above: -1, rise: -45 },
    recoil: { along: 0.87, above: 0.03, rise: 10 },
  } as const satisfies Readonly<Record<string, ICarriage>>;

  /**
   * The place of the front sight for a way to hold a pistol, in the shooter's own arm, so
   * that every body holds it alike.
   *
   * @param side The shooting hand, whose own eye looks along the sights.
   * @param mark What the shooter looks at, its origin.
   * @param carriage The way to hold it, such as `CARRIAGES.aim`.
   * @returns A goal of {@link present} and {@link fire}, read live.
   */
  export function carried(
    side: AutoMovieHumanSide,
    mark: IAutoMovieMotionFrameTarget,
    carriage: ICarriage,
  ): IAutoMovieMotionFrameTargetProportional {
    const { along, above, rise } = carriage;
    return levelled(
      { type: "link", link: side === "left" ? "leftEye" : "rightEye" },
      mark,
      rise,
      arm(along),
      arm(above),
    );
  }

  export type IDraw = Pick<
    AutoMovieMotionHumanHandling.IPickUp,
    "prop" | "hand" | "lift" | "reach" | "gripClosed" | "liftOff" | "lifted" | "carry"
  >;

  /** Lift the grip clear of the holster by the authored height. */
  export function draw(props: IDraw): IAutoMovieMotionHumanPlay {
    return {
      ...AutoMovieMotionHumanHandling.pickUp({ ...props, handle: "grip" }),
      name: "draw",
    };
  }

  export function holster(
    props: AutoMovieMotionHumanHandling.IPutDown,
  ): IAutoMovieMotionHumanPlay {
    return { ...AutoMovieMotionHumanHandling.putDown(props), name: "holster" };
  }

  export function present(p: IPresent): IAutoMovieMotionHumanPlay {
    return rangedPlay("present", shooting(p), (hand) => ({
      decisive: "presented",
      yields: freeArm(hand),
      timing: {
        phases: [
          { name: "raise", length: p.raise, event: false },
          { name: "presented", length: p.hold, fixed: true },
        ],
      },
      groups: {
        action: [
          AutoMovieMotionHumanReach.arm({
            side: hand,
            stages: [sight(sights(p.gun), p.goal, "presented", "end")],
          }),
          AutoMovieMotionHumanCustody.prepareCarry({
            prop: p.gun,
            sides: [hand],
            start: "start",
            end: "end",
          }),
        ],
      },
    }));
  }

  /**
   * Shoot once. The index finger pulls the trigger, which breaks at `break`, and lets it
   * out after the kick. The sight stays on target through lock time and recoil starts at
   * launch.
   */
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
        ...pull(p.gun, hand, p.trigger === undefined ? "trigger" : p.trigger, "break", "risen", "end"),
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

    /** Where both hands are held up, such as {@link HANDS_UP}; on the back of the head when absent. */
    at?: IHandPlace;

    /**
     * How far from the middle of the head each palm lies, in hand breadths; 0.5 when absent.
     *
     * @minimum 0
     */
    apart?: number;
  }

  /** Both hands up beside the head, the palms ahead. An authored choice. */
  export const HANDS_UP = {
    out: 1.7,
    up: 0.9,
    ahead: 0.4,
    fingers: { x: 0.1, y: 1, z: 0 },
    palm: { x: 0, y: 0, z: 1 },
  } as const satisfies IHandPlace;

  /** Give up: both palms lie on the back of the head, or the hands are up, until the hold ends. */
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
              type: "goal", start: "surrendered", end: "end",
              ...(p.at === undefined ? {
                touch: true,
                goal: {
                  effector: { type: "hand", side },
                  target: {
                    type: "place", name: "palmSection", side, bone: "head", region: "headBack", lateral: p.apart ?? 0.5, face: "back",
                  },
                  align: "contact",
                },
              } : {
                goal: {
                  effector: { type: "hand", side, surface: p.at.from !== undefined && "reach" in p.at.from ? "wrist" : "palm" },
                  target: handPlace(side, p.at), align: "frame",
                },
              }),
            }],
          })) },
      },
    };
  }

  function sights(prop: string): IAutoMovieMotionHumanEffectorHeld {
    return {
      type: "held",
      prop,
      site: "frontSight",
      axis: { from: "sight", to: "frontSight" },
    };
  }

  function shooting(
    p: Pick<IPresent, "hand" | "gun">,
  ): AutoMovieHumanSide | IAutoMovieMotionHumanSideRule {
    return p.hand ?? { type: "holder", prop: p.gun };
  }
}
