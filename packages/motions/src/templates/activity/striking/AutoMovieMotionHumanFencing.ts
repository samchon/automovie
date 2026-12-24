import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanSword,
  IAutoMovieMotionHumanSwordGuard,
  IAutoMovieMotionHumanWeapon,
  IAutoMovieVector3,
} from "@automovie/interface";

import { CUT_PACE } from "../../../internal/fight/CUT_PACE";
import { CUT_SWING } from "../../../internal/fight/CUT_SWING";
import { CUT_WINDUP } from "../../../internal/fight/CUT_WINDUP";
import type { IBladePace } from "../../../internal/fight/IBladePace";
import { THRUST_PACE } from "../../../internal/fight/THRUST_PACE";
import { fightBlade } from "../../../internal/fight/fightBlade";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanWeapon } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanWeapon";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanHousehold } from "../../everyday/household/AutoMovieMotionHumanHousehold";
import { AutoMovieMotionHumanLocomotion } from "../../locomotion/walking/AutoMovieMotionHumanLocomotion";

/** A weapon stays in its entered grip until explicitly dropped. */
export namespace AutoMovieMotionHumanFencing {
  export interface IArmedTravel extends AutoMovieMotionHumanLocomotion.ITravel {
    prop: string;
    side: AutoMovieHumanSide;
  }

  /** Keep the weapon on the travelling hand through waits and stops. */
  export function armedTravel(
    { prop, side, ...route }: IArmedTravel,
  ): IAutoMovieMotionHumanPlay {
    const travel: IAutoMovieMotionHumanPlay = AutoMovieMotionHumanLocomotion.travel(
      route,
    );
    return {
      name: "armedTravel",
      law: {
        ...travel.law,
        parts: [
          ...travel.law.parts,
          { type: "inputs", name: "weapon", over: ["base"] },
        ],
      },
      binding: {
        ...travel.binding,
        groups: {
          ...travel.binding?.groups,
          weapon: [
            AutoMovieMotionHumanCustody.prepareCarry({
              prop,
              sides: [side],
              start: "start",
              end: "end",
            }),
          ],
        },
      },
    };
  }

  /** Release with the weapon's entered motion at dropped. */
  export function dropWeapon(
    props: AutoMovieMotionHumanHousehold.IDropObject,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...AutoMovieMotionHumanHousehold.dropObject(props),
      name: "dropWeapon",
    };
  }

  export interface IGuard {
    blade: string;
    side: AutoMovieHumanSide;
    guard: IAutoMovieMotionHumanSwordGuard.Guard;

    /**
     * Blade shoulder frame, +Y toward the point and +Z toward the true edge. The guard's own
     * place before the performer when absent.
     */
    goal?: IAutoMovieMotionFrameTarget;

    /**
     * Seconds to `stroke`; 0.5 when absent.
     *
     * @exclusiveMinimum 0
     */
    raise?: number;

    /**
     * Seconds in guard.
     *
     * @exclusiveMinimum 0
     */
    hold: number;
    support?: IAutoMovieMotionHumanCustody.ISupport<"stroke" | "end">;
  }

  /**
   * Carry the blade to a guard and hold it there without changing grips.
   *
   * @param p The blade, the guard and its seconds.
   * @returns The guard, decided at `stroke`.
   */
  export function guard(
    { blade, side, guard, goal = fightBlade.guard(
      side,
      guard,
    ), raise = 0.5, hold, support }: IGuard,
  ): IAutoMovieMotionHumanPlay {
    return {
      name: "guard",
      law: {
        type: "human",
        timing: { type: "input" },
        base: AutoMovieMotionHumanBase.entered({
          require: { held: [{ prop: blade, side }] },
        }),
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
        groups: {
          weapon: [
            AutoMovieMotionHumanCustody.move({
              prop: blade,
              lead: side,
              frame: { type: "root" },
              path: [
                { time: "stroke", pose: goal },
                { time: "end", pose: goal },
              ],
              ...(support === undefined ? {} : { support }),
            }),
          ],
        },
      },
    };
  }

  /** A stroke of a held weapon or of the bare fist. What is absent is the stroke's own. */
  export interface IAttack extends Omit<IAutoMovieMotionHumanWeapon.IStrike,
    "limb" | "effector" | "start" | "time" | "end" | "peak" | "speed" | "follow" | "through" | "taken"
    | "windup" | "swing" | "windupTime" | "throughTime" | "target" | "outcome"> {
    /** The held weapon; the bare fist when absent. */
    blade?: string;

    /** The handle that defines the working line. Defaults to grip. */
    handle?: string;
    side: AutoMovieHumanSide;

    /** What is struck; the place at the end of a stretched arm, for a stroke at nobody, when absent. */
    target?: IAutoMovieMotionFrameTarget;

    /** How the contact is decided. It lands on a target, and strikes at nobody without one, when absent. */
    outcome?: IAutoMovieMotionHumanWeapon.IStrike["outcome"];

    /** The stroke stops a forearm short of the target, for a parry to meet it there. */
    parried?: boolean;

    /**
     * Metres per second at the contact; 8 for a cut and 3 for a thrust when absent.
     *
     * @exclusiveMinimum 0
     */
    speed?: number;

    /**
     * The unit direction through the target in the target's own frame. The stroke's own way,
     * as the performer sees the target, when absent.
     */
    through?: IAutoMovieVector3;

    /**
     * Seconds of the delivery; 0.26 for a cut and 0.35 for a thrust when absent.
     *
     * @exclusiveMinimum 0
     */
    delivery?: number;

    /**
     * Travel in metres after contact; some centimetres when absent and none where the stroke
     * is parried or a feint.
     *
     * @minimum 0
     */
    follow?: number;

    /**
     * Seconds of that travel.
     *
     * @minimum 0
     */
    followSeconds?: number;

    /**
     * Seconds back to the entered hold; 0.4 for a cut and 0.45 for a thrust when absent.
     *
     * @exclusiveMinimum 0
     */
    recovery?: number;
    taken?: never;

    /** The front foot steps or lunges with the stroke; the feet stay when absent. */
    advance?: "step" | "lunge";

    /** The foot in front; the one the entered stance has when absent. */
    lead?: AutoMovieHumanSide;

    /** The author's own footwork, in place of `advance`. */
    footwork?: IAutoMovieMotionHumanOperand;
  }

  export interface IThrust extends IAttack {
    tip?: string;
  }

  /** The target is the staged parry contact. The opposing blade takes over there. */
  export interface ITaken extends Omit<
    IThrust,
    "outcome" | "follow" | "followSeconds" | "recovery" | "taken"
  > {
    blade: string;
    taken: true;
    recovery?: never;
    outcome?: { type: "land" };
    follow?: 0;
    followSeconds?: 0;
  }

  /** The line of a cut. What is absent is the line's own. */
  export interface ILine {
    /** The side the cut comes from, as the performer sees it. */
    from: IAutoMovieMotionHumanSword.Line;
    edge?: string;

    /** Degrees the blade turns from the windup to the contact; 110 when absent. */
    swing?: number;

    /** Where the edge is before the delivery. */
    windup?: { target: IAutoMovieMotionFrameTarget };

    /**
     * Seconds to the start of delivery from the entered hold; 0.22 when absent.
     *
     * @exclusiveMinimum 0
     */
    windupSeconds?: number;
  }

  export interface ICut extends IThrust, ILine {}

  export interface ITakenCut extends ITaken, ILine {}

  /**
   * Drive the edge through the target along one of the eight lines.
   *
   * @param p The blade, the line and the target.
   * @returns The cut, decided at `stroke`.
   */
  export function cut(
    { edge = "edge", from, windup, windupSeconds = CUT_WINDUP, swing = CUT_SWING, ...attack }: ICut | ITakenCut,
  ): IAutoMovieMotionHumanPlay {
    const tool = wielded(attack, edge);
    return stroke(
      "cut",
      attack,
      tool,
      CUT_PACE,
      from,
      fightBlade.through(attack.side, from),
      {
        edge,
        windupSeconds,
        windup: windup ?? { target: fightBlade.windup(tool, from) },
        swing,
      },
    );
  }

  /**
   * Drive the point straight ahead, or along the authored line.
   *
   * @param attack The blade and the target.
   * @returns The thrust, decided at `stroke`.
   */
  export function thrust(attack: IThrust | ITaken): IAutoMovieMotionHumanPlay {
    return stroke("thrust", attack, wielded(attack), THRUST_PACE, "thrust", {
      x: 0,
      y: 0,
      z: 1,
    });
  }

  function wielded(
    { blade, side, handle = "grip", tip = "point" }: IThrust | ITaken,
    site: string = tip,
  ): fightBlade.ITool {
    return { blade, side, handle, tip, site };
  }

  function stroke(
    name: string, attack: IThrust | ITaken, { blade, side, handle, tip, site }: fightBlade.ITool, pace: IBladePace, line: string,
    way: IAutoMovieVector3, cut?: Required<Omit<ILine, "from">>,
  ): IAutoMovieMotionHumanPlay {
    const {
      blade: _, side: _side, handle: _handle, tip: _tip, taken: _taken, target = fightBlade.ahead(
        { blade, side, handle, tip, site },
      ),
      outcome = attack.target === undefined
        ? { type: "extend" }
        : { type: "land" }, parried = false, advance, lead, footwork,
      speed = pace.speed, delivery = pace.delivery, recovery = pace.recovery, through, follow: authored, followSeconds, ...drive
    } = attack;
    // A parried stroke and a feint go nowhere past their mark, and a taken one does not come back.
    const stops = attack.taken === true || parried || outcome.type === "feint";
    const follow = authored ?? (stops ? 0 : pace.follow);
    const own = through === undefined ? fightBlade.seen(target) : target;
    const feet = footwork ??
      (advance === undefined ? undefined : fightBlade.advance(advance, lead, attack.taken === true));
    return {
      name,
      law: {
        type: "human", timing: { type: "input" },
        base: feet === undefined
          ? AutoMovieMotionHumanBase.entered(blade === undefined ? {} : { require: { held: [{ prop: blade, side }] } })
          : { type: "input", name: "feet", operation: feet.type },
        parts: [{ type: "inputs", name: "weapon", over: ["base"] }],
        policy: { decisive: "stroke" },
      },
      binding: {
        timing: {
          phases: [
            ...(cut === undefined ? [] : [{ name: "prepare", length: cut.windupSeconds, fixed: true }]),
            { name: "strokeStart", length: delivery, fixed: true },
            { name: "stroke", length: followSeconds ?? (follow === 0 ? 0 : pace.followSeconds), fixed: true },
            { name: "strokeEnd", length: attack.taken ? 0 : recovery, fixed: true },
          ],
          names: { strokeStart: line, strokeEnd: "relax" },
        },
        ...(feet === undefined ? {} : { operands: { feet } }),
        groups: { weapon: [
          ...(blade === undefined ? [] : [AutoMovieMotionHumanCustody.tool({
            prop: blade, side, tip, from: handle, ...(cut === undefined ? {} : { edge: cut.edge }),
          })]),
          AutoMovieMotionHumanWeapon.strike({
            ...drive, speed, follow, outcome, target: parried ? fightBlade.short(own) : own, through: through ?? way,
            limb: side === "left" ? "leftArm" : "rightArm",
            effector: blade === undefined
              ? { type: "hand", side, surface: "fist" }
              : { type: "held", prop: blade, site },
            start: "start", time: "stroke",
            // A bare fist goes from its windup to the target. Only a held weapon turns about the hand.
            ...(cut === undefined ? {} : { windupTime: "strokeStart", windup: cut.windup, ...(blade === undefined ? {} : { swing: cut.swing }) }),
            ...(follow === 0 ? {} : { throughTime: "strokeEnd" }),
            ...(attack.taken ? {} : { end: "end" }),
          }),
        ] },
      },
    };
  }
}
