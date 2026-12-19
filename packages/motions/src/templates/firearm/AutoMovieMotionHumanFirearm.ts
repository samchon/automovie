import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanLexiconParams,
  IAutoMovieMotionHumanPartCustodyCarry,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieMotionHumanWeaponPresent,
  IAutoMovieMotionTarget,
  IAutoMovieResult,
} from "@automovie/interface";

import { layOnLine } from "../../internal/aimed-line/layOnLine";
import { sightLine } from "../../internal/aimed-line/sightLine";
import { FIREARM_POSES } from "../../internal/firearm/FIREARM_POSES";
import { performLayered } from "../../internal/layered-action/performLayered";
import { performSided } from "../../internal/layered-action/performSided";
import { HUMAN_FIREARM_DRAW } from "../../internal/staged-motion/prop-poses/presets/HUMAN_FIREARM_DRAW";
import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanHandling } from "../interaction/handling/AutoMovieMotionHumanHandling";

/**
 * A handgun drawn from its holster, presented and fired, holstered again, and
 * the surrender it compels.
 *
 * The draw takes the gun into the shooting hand, which keeps it through every
 * act after. The sights lie on the line from the shooting side's eye to the
 * target, or at a ready carriage beside it. The other hand stays free.
 */
export namespace AutoMovieMotionHumanFirearm {
  /** The carriages a handgun is presented to. */
  export type Carriage = "aim" | "highReady" | "lowReady";

  /** A handgun brought to a carriage and held. */
  export interface IPresent {
    /** The gun in hand. */
    gun: string;

    /**
     * The shooting hand, which holds the gun; the hand that holds it when
     * absent, or the dominant hand when not one alone does.
     */
    hand?: AutoMovieHumanSide;

    /**
     * What is aimed at or faced; a point 10 m ahead on the heading when
     * absent.
     */
    target?: IAutoMovieMotionTarget;

    /** The carriage; `aim` when absent. */
    carriage?: Carriage;

    /**
     * Seconds the carriage is held once reached, at least 0; 1 when absent.
     *
     * @minimum 0
     */
    hold?: number;
  }

  /** One shot from a handgun in hand. */
  export interface IFire extends Omit<IPresent, "carriage" | "hold"> {
    /**
     * What leaves the muzzle, how fast, and how long after the trigger breaks.
     * Nothing is launched when absent.
     */
    shot?: IAutoMovieMotionHumanWeaponPresent.IWieldShot;
  }

  /**
   * Draw the holstered firearm: take it by its grip, its bore in line with the
   * forearm, and lift it 0.15 m clear.
   *
   * @param context The performer and the firearm as `prop`.
   * @returns The draw, with the events of
   *   `AutoMovieMotionHumanHandling.pickUp`.
   * @mechanics delegated
   */
  export function draw(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconParams["weaponFirearm"]["draw"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return AutoMovieMotionHumanHandling.pickUp({
      ...context,
      params: { ...context.params, ...HUMAN_FIREARM_DRAW },
    });
  }

  /**
   * Put the firearm in hand back in its holster.
   *
   * @param context The performer, the firearm as `prop` and the holster's
   *   place: a world point (`to`), a bone (`on`), such as the hips, or a prop's
   *   socket (`onto`).
   * @returns The holstering, with the events of
   *   `AutoMovieMotionHumanHandling.putDown`.
   * @mechanics delegated
   */
  export function holster(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanLexiconParams["weaponFirearm"]["holster"]
    >,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return AutoMovieMotionHumanHandling.putDown(context);
  }

  /**
   * Bring a handgun in hand to the line of aim or a ready carriage and hold it.
   *
   * `aim` lays the sights on the line from the eye to the target at arm's
   * length. `highReady` holds the gun at the chest with the muzzle 45° above
   * the line, and `lowReady` lower with the muzzle 45° below it. The gun
   * arrives at `presented`, 0.7 s after the start (provisional).
   *
   * @param context The performer with the gun in hand, the target and the
   *   carriage.
   * @returns The presentation, `presented` decisive. The head and the other arm
   *   stay free.
   * @mechanics delegated
   */
  export function present(
    context: IAutoMovieMotionHumanActionContext<IPresent>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const p: IPresent = context.params;
    return performSided<"start" | "raise" | "presented" | "end">(
      context,
      p.hand ?? shooting(p.gun),
      (hand: AutoMovieHumanSide) => ({
        decisive: "presented",
        yields: freed(hand),
        timing: {
          phases: [
            { name: "raise", length: 0.7, event: false },
            { name: "presented", length: p.hold ?? 1, fixed: true },
          ],
        },
        limbs: [
          AutoMovieMotionHumanReach.arm({
            side: hand,
            stages: [
              layOnLine(
                sights(p.gun),
                sightLine(`${hand}Eye`, p.target),
                FIREARM_POSES[p.carriage ?? "aim"],
                "presented",
              ),
            ],
          }),
        ],
        effects: [keep(p.gun, hand)],
      }),
    );
  }

  /**
   * Fire one shot from a handgun in hand.
   *
   * The sights come onto the line of aim as the trigger is pressed. The trigger
   * breaks at `break`, 0.1 s after the start. The round leaves after the lock
   * time, at `launch` when there is one. The muzzle then rises 10° about the
   * hand for 0.07 s to `risen` and is back on the line 0.25 s later
   * (provisional).
   *
   * @param context The performer with the gun in hand, the target and the shot.
   * @returns The shot, `break` decisive. The head and the other arm stay free.
   * @mechanics delegated
   */
  export function fire(
    context: IAutoMovieMotionHumanActionContext<IFire>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const p: IFire = context.params;
    const lock: number = p.shot?.lock ?? 0;
    const leaves: "break" | "launch" = lock > 0 ? "launch" : "break";
    const gun: IAutoMovieMotionHumanEffectorHeld = sights(p.gun);
    return performSided<"press" | "break" | "launch" | "risen" | "start" | "end">(
      context,
      p.hand ?? shooting(p.gun),
      (hand: AutoMovieHumanSide) => {
        const line: ReturnType<typeof sightLine> = sightLine(`${hand}Eye`, p.target);
        return {
          decisive: "break",
          yields: freed(hand),
          timing: {
            phases: [
              { name: "press", length: 0.1, event: false },
              ...(lock > 0
                ? [{ name: "break" as const, length: lock, fixed: true }]
                : []),
              { name: leaves, length: 0.07 },
              { name: "risen", length: 0.25 },
            ],
          },
          limbs: [
            AutoMovieMotionHumanReach.arm({
              side: hand,
              stages: [
                layOnLine(gun, line, FIREARM_POSES.aim, "break", leaves),
                layOnLine(gun, line, FIREARM_POSES.recoil, "risen"),
                layOnLine(gun, line, FIREARM_POSES.aim, "end"),
              ],
            }),
          ],
          effects: [
            keep(p.gun, hand),
            ...(p.shot === undefined
              ? []
              : [
                  AutoMovieMotionHumanCustody.loose({
                    prop: p.shot.prop,
                    time: leaves,
                    line: { type: "mouth", prop: p.gun, site: "muzzle" },
                    speed: p.shot.speed,
                  }),
                ]),
          ],
        };
      },
    );
  }

  /** A surrender held with the hands on the head. */
  export interface ISurrender {
    /**
     * Seconds held once the hands are on the head, at least 0; 2 when absent.
     *
     * @minimum 0
     */
    hold?: number;
  }

  /**
   * Surrender: lay both open hands on the back of the head and hold.
   *
   * The palms meet the back of the head beside the midline, fingers toward each
   * other, at `surrendered`, 0.8 s after the start (provisional), and stay
   * there.
   *
   * @param context The performer with empty hands and the hold.
   * @returns The surrender, `surrendered` decisive. The head stays free.
   * @mechanics delegated
   */
  export function surrender(
    context: IAutoMovieMotionHumanActionContext<ISurrender>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return performLayered<"start" | "raise" | "surrendered" | "end">(context, {
      decisive: "surrendered",
      yields: ["head"],
      timing: {
        phases: [
          { name: "raise", length: 0.8, event: false },
          {
            name: "surrendered",
            length: context.params.hold ?? 2,
            fixed: true,
          },
        ],
      },
      limbs: (["left", "right"] as const).map((side: AutoMovieHumanSide) =>
        AutoMovieMotionHumanReach.arm({
          side,
          shape: "flat",
          stages: [
            {
              type: "goal",
              goal: {
                effector: { type: "hand", side },
                target: { type: "place", name: "behindHead", side },
                align: "contact",
              },
              start: "surrendered",
              touch: true,
            },
          ],
        }),
      ),
    });
  }

  /** The gun's sights, from the rear one to the front one. */
  function sights(gun: string): IAutoMovieMotionHumanEffectorHeld {
    return {
      type: "held",
      prop: gun,
      site: "frontSight",
      axis: { from: "sight", to: "frontSight" },
    };
  }

  /** The shooting hand keeps the gun through the act. */
  function keep(
    gun: string,
    hand: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanPartCustodyCarry<"start" | "end"> {
    return AutoMovieMotionHumanCustody.prepareCarry({
      prop: gun,
      sides: [hand],
      start: "start",
      end: "end",
    });
  }

  /** The hand that holds the gun, or the dominant one when not one alone does. */
  function shooting(gun: string): IAutoMovieMotionHumanSideRule {
    return {
      type: "holder",
      prop: gun,
      otherwise: { type: "dominant", limb: "hand" },
    };
  }

  /** The head and the arm that does not shoot. */
  function freed(
    hand: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanPrepared["yields"] {
    return hand === "right"
      ? ["head", "leftArm", "leftHand"]
      : ["head", "rightArm", "rightHand"];
  }
}
