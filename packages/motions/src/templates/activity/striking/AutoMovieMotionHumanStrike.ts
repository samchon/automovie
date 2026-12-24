import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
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

import { FIGHT_LIFT } from "../../../internal/fight/FIGHT_LIFT";
import { FOIBLE } from "../../../internal/fight/FOIBLE";
import { FORTE } from "../../../internal/fight/FORTE";
import type { FightBlowKind } from "../../../internal/fight/FightBlowKind";
import type { FightStepDirection } from "../../../internal/fight/FightStepDirection";
import { fightBlade } from "../../../internal/fight/fightBlade";
import { fightBlow } from "../../../internal/fight/fightBlow";
import { fightDefence } from "../../../internal/fight/fightDefence";
import { fightPlaces } from "../../../internal/fight/fightPlaces";
import { fightSteps } from "../../../internal/fight/fightSteps";
import { nearFoot } from "../../../internal/fight/nearFoot";
import { stepMark } from "../../../internal/fight/stepMark";
import { AutoMovieMotionHumanCustody as Custody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanStep as Step } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanGuard as Guard } from "../../../primitives/human/authoring/gesture/AutoMovieMotionHumanGuard";
import { AutoMovieMotionHumanWeapon as Weapon } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanWeapon";
import { AutoMovieMotionHumanBase as Base } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFlight as Flight } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanReach as Reach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide as Side } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanFencing as Fencing } from "./AutoMovieMotionHumanFencing";

/** Fighting stance, stage fencing and unarmed strikes. */
export namespace AutoMovieMotionHumanStrike {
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
  /** A step with a blade that brings its own feet, for any body. */
  export interface IBladeStep {
    /** Which way, seen from the stance. */
    direction: FightStepDirection;

    /**
     * How long the step is, in the performer's half shoulder widths; 1.15 when absent.
     *
     * @exclusiveMinimum 0
     */
    length?: number;

    /** The foot in front; the one the entered stance has when absent. */
    lead?: AutoMovieHumanSide;

    /**
     * Seconds of the whole step; 0.52 when absent.
     *
     * @exclusiveMinimum 0
     */
    seconds?: number;

    /** The instant a prop may move on; the first landing when absent. */
    propCue?: IBladeFootwork["propCue"];
    trunk?: IBladeFootwork["trunk"];

    /** Only footwork of the author's own names the first foot. */
    first?: never;
  }
  /**
   * Move one foot and bring the other foot after it.
   *
   * A direction alone steps with the near foot first, by the same length for both. Marks
   * and seconds of the author's own play instead when `first` is given.
   *
   * @param p The direction, or the marks of both feet.
   * @returns The footwork, decided at `propCue`.
   */
  export function stageBladeFootwork(
    p: IBladeFootwork | IBladeStep,
  ): IAutoMovieMotionHumanPlay {
    if (p.first !== undefined) return footwork([p.firstSeconds, p.between, p.followSeconds, p.hold], p.propCue,
      stepped(p.first, p.firstGoal, p.followGoal, p.lift), [p.trunk]);
    const { direction, length = 1.15, lead, seconds = 0.52, propCue = "firstSettle", trunk } = p;
    const going = (front: AutoMovieHumanSide): Operand => {
      const first = nearFoot(front, direction);
      const mark = (side: AutoMovieHumanSide) => stepMark(side, direction, {
        shoulderHalfWidth: length,
      });
      return stepped(first, mark(first), mark(Side.other(first)), FIGHT_LIFT);
    };
    return footwork(
      [0.37, 0.09, 0.35, 0.19].map((share) => share * seconds),
      propCue,
      lead === undefined
        ? Reach.side(Guard.stance("lead"), going("left"), going("right"))
        : going(lead),
      trunk === undefined ? [] : [trunk],
    );
  }
  /** Hold the middle guard on the opponent's line. */
  export function enGarde(
    props: Omit<Fencing.IGuard, "guard">,
  ): IAutoMovieMotionHumanPlay {
    return { ...Fencing.guard({ ...props, guard: "middle" }), name: "enGarde" };
  }
  /** Cut straight down through the target. */
  export function cut(
    props: Omit<Fencing.ICut, "from" | "through">,
  ): IAutoMovieMotionHumanPlay {
    return Fencing.cut({ ...props, from: "above" });
  }

  export interface ILunge extends Omit<
    Fencing.IThrust,
    "footwork" | "advance"
  > {
    /**
     * Forward travel of the lead foot in metres; seven tenths of the performer's leg when absent.
     *
     * @exclusiveMinimum 0
     */
    travel?: number;
  }

  /**
   * Land with the point and return over the same stance.
   *
   * @param p The blade, the target, the leading foot and its travel.
   * @returns The lunge, decided at `stroke`.
   */
  export function lunge(
    { travel, ...attack }: ILunge,
  ): IAutoMovieMotionHumanPlay {
    const { lead } = attack;
    const going = (side: AutoMovieHumanSide): Operand =>
      Step.lunge({
        side,
        travel: travel!,
        start: "strokeStart",
        time: "stroke",
        back: "end",
      });
    return {
      ...Fencing.thrust({
        ...attack,
        ...(travel === undefined ? { advance: "lunge" } : {
          footwork: lead === undefined ? Reach.side(Guard.stance("lead"), going("left"), going("right")) : going(lead),
        }),
      }),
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

    /** The working line by the blade's sites; from `grip` to `point` with `edge` when absent. */
    axis?: IAutoMovieMotionHumanEffector.IAxis;

    /**
     * Share of the working line from the grip to the tip. A sixth, near the hilt, parries and
     * five sixths, near the point, is taken when absent.
     *
     * @minimum 0
     * @maximum 1
     */
    along?: number;
  }

  export interface IMeeting {
    against: IAutoMovieMotionPerformance.IActionKey;

    /**
     * Share of the partner's blade that is met. Five sixths, near its point, by a parry and a
     * sixth, near its hilt, by a taken blade when absent.
     *
     * @minimum 0
     * @maximum 1
     */
    share?: number;
  }

  export interface IParry extends IBlade {
    /** A partner's moving blade, or a fixed line for a drill; the line of `closes` when absent. */
    line?: Target | IMeeting;

    /** The line a drill closes, seen by the performer; `highOutside` when absent. */
    closes?: fightBlade.Closes;

    /** Seconds to the parry; 0.3 when absent. */
    approach?: IAutoMovieMotionHumanPhases.Length;

    /**
     * Seconds the parry stands; 0.25 when absent.
     *
     * @exclusiveMinimum 0
     */
    hold?: number;
  }

  /**
   * Close a line and hold it, against a partner's blade or alone.
   *
   * @param p The blade, what it meets and the seconds.
   * @returns The parry, decided at `stroke`.
   */
  export function parry(p: IParry): IAutoMovieMotionHumanPlay {
    const { line = fightBlade.closing(
      p.side,
      p.closes ?? "highOutside",
    ), approach = 0.3, hold = 0.25, along = FORTE } = p;
    return meet(
      "parry",
      p,
      along,
      "type" in line
        ? line
        : { type: "against", part: "wielded", share: FOIBLE, ...line },
      {
        phases: [
          { name: "strokeStart", length: approach, fixed: true },
          { name: "stroke", length: hold, fixed: true },
        ],
      },
    );
  }

  /** Keep the blade on the parry for the full stated bind. */
  export function bind(p: IParry): IAutoMovieMotionHumanPlay {
    return { ...parry(p), name: "bind" };
  }

  export interface ITaken extends IBlade, IMeeting {
    until: IAutoMovieMotionPerformance.IActionKey;
  }

  /** Follow the blade that stopped the attack until the freeing action ends. */
  export function taken(
    { against, share = FORTE, until, along = FOIBLE, ...blade }: ITaken,
  ): IAutoMovieMotionHumanPlay {
    return meet(
      "taken",
      blade,
      along,
      { type: "against", part: "wielded", against, share },
      {
        phases: [
          {
            name: "stroke",
            length: { type: "until", against: until, event: "end" },
            fixed: true,
          },
        ],
      },
      against,
    );
  }

  export interface IGuard extends Omit<
    Guard.ITake<string>,
    "start" | "time" | "end" | "holdEnd"
  > {
    gloves: Gloves;
    rearSeconds: number;
    leadSeconds: number;
    hold: number;
  }

  /** Set the rear foot before the lead, then hold both gloves up. */
  export function guard(
    { gloves, rearSeconds, leadSeconds, hold, ...stance }: IGuard,
  ): IAutoMovieMotionHumanPlay {
    const [feet, ...torso] = Guard.take({
      ...stance,
      start: "start",
      time: "rearSet",
      end: "set",
      holdEnd: "end",
    });
    return movement(
      "guard",
      {
        phases: [
          { name: "startStep", length: rearSeconds, fixed: true },
          { name: "rearSet", length: leadSeconds, fixed: true },
          { name: "set", length: hold, fixed: true },
        ],
      },
      "set",
      feet!,
      [
        ...torso,
        Guard.hold({
          targets: gloves,
          start: "start",
          ready: "set",
          end: "end",
          ...(stance.lead === undefined ? {} : { lead: stance.lead }),
        }),
      ],
    );
  }

  /** A fighter's guard that brings its own stance and gloves. */
  export interface IFightingGuard {
    /** What the stance's line runs to, such as the opponent; the entered line when absent. */
    facing?: Target;

    /** The foot in front; the one the entered stance has when absent. */
    lead?: AutoMovieHumanSide;

    /**
     * Seconds the guard is held once set.
     *
     * @exclusiveMinimum 0
     */
    hold: number;

    /**
     * Seconds each foot takes to its place; 0.3 when absent.
     *
     * @exclusiveMinimum 0
     */
    stepSeconds?: number;

    /** The hips dipping and rising over the set feet; still when absent. */
    bounce?: IGuard["bounce"];

    /** The gloves, in place of an open guard at the height of the ears. */
    gloves?: Gloves;
  }

  /**
   * Take a fighter's stance and hold both gloves up, on any body.
   *
   * The rear foot is set and then the lead one, hip wide on the line to the opponent. The
   * knees give 30 degrees, the shoulders turn their lead side ahead and the chin tucks.
   *
   * @param p The opponent, the leading foot and the seconds.
   * @returns The guard, decided at `set`.
   */
  export function fightingGuard(
    { facing, hold, stepSeconds = 0.3, gloves = fightPlaces.GLOVES, lead, bounce }: IFightingGuard,
  ): IAutoMovieMotionHumanPlay {
    return guard({
      targets: {
        left: fightPlaces.stance("left", facing),
        right: fightPlaces.stance("right", facing),
      },
      depth: { type: "knee", degrees: 30 },
      tuck: 10,
      lift: FIGHT_LIFT,
      gloves,
      hold,
      rearSeconds: stepSeconds,
      leadSeconds: stepSeconds,
      ...(lead === undefined ? {} : { lead }),
      ...(bounce === undefined ? {} : { bounce }),
    });
  }

  /** Steps in a stance that bring their own feet. */
  export interface IFightingStep {
    /** Which way, seen from the stance. */
    direction: FightStepDirection;

    /**
     * How many steps; 1 when absent.
     *
     * @minimum 1
     * @multipleOf 1
     */
    steps?: number;

    /**
     * How long one step is, in the performer's half shoulder widths; 1.15, half the
     * stance, when absent.
     *
     * @exclusiveMinimum 0
     */
    length?: number;

    /**
     * Seconds each foot is on its way; 0.2 when absent.
     *
     * @exclusiveMinimum 0
     */
    seconds?: number;

    /** The foot in front; the one the entered stance has when absent. */
    lead?: AutoMovieHumanSide;

    /** The gloves, in place of an open guard at the height of the ears. */
    gloves?: Gloves;
  }

  /**
   * Step without leaving the stance: the near foot goes first and the other follows by
   * the same length, with both gloves up.
   *
   * @param p The way, the count, the length and the leading foot.
   * @returns The steps, decided at the last landing, `set`.
   */
  export function fightingStep(
    { direction, steps = 1, length = 1.15, seconds = 0.2, lead, gloves = fightPlaces.GLOVES }: IFightingStep,
  ): IAutoMovieMotionHumanPlay {
    const feet = (side: AutoMovieHumanSide) => fightSteps(side, {
      direction,
      steps,
      length,
      seconds,
    });
    const stepping = (side: AutoMovieHumanSide): Operand =>
      Base.footwork({
        start: "start",
        end: "end",
        lift: FIGHT_LIFT,
        steps: feet(side).footfalls,
      });
    // Both stances take the same seconds, so either clock fits.
    return movement(
      "step",
      { phases: feet("left").phases, names: { end: "set" } },
      "set",
      lead === undefined
        ? Reach.side(Guard.stance("lead"), stepping("left"), stepping("right"))
        : stepping(lead),
      [
        Guard.hold({
          targets: gloves,
          start: "start",
          end: "end",
          ...(lead === undefined ? {} : { lead }),
        }),
      ],
    );
  }

  export interface IStep {
    timing: Timing;
    feet: Omit<IAutoMovieMotionHumanBase.IFootwork<string>, "phases" | "start" | "end">;
    gloves: Gloves;
    lead?: AutoMovieHumanSide;
  }

  /** Keep the gloves up through the authored footfalls up to set and recovery. */
  export function step(
    { timing, feet, gloves, lead }: IStep,
  ): IAutoMovieMotionHumanPlay {
    return movement(
      "step",
      timing,
      "set",
      Base.footwork({ ...feet, start: "start", end: "end" }),
      [
        Guard.hold({
          targets: gloves,
          start: "start",
          end: "end",
          ...(lead === undefined ? {} : { lead }),
        }),
      ],
    );
  }

  export interface IDefend extends IAutoMovieMotionHumanWeapon.IDefend {
    kind: IAutoMovieMotionHumanDefend.Kind;
    /** Movements on read, set, contact, release and recovered. */
    response: readonly [Operand, ...Operand[]];
  }

  /** A defence that brings its own movements, for any body. */
  export interface INamedDefend extends Pick<
    IAutoMovieMotionHumanWeapon.IDefend,
    "against" | "reading" | "outcome"
  > {
    kind: IAutoMovieMotionHumanDefend.Kind;

    /** The defender's own region under attack, which a parry keeps its hand before; the face when absent. */
    region?: AutoMovieHumanoidRegion;

    /** Seconds the limb or the head takes to its place; 0.24 when absent. */
    movement?: IDefend["movement"];

    /** Seconds the defence stands after the contact; 0.15 when absent. */
    hold?: IDefend["hold"];

    /** Seconds back to the guard; 0.35 when absent. */
    recovery?: IDefend["recovery"];

    /** Only a defence of the author's own states its movements. */
    response?: never;
  }

  /**
   * Answer a placed attack on its reaction clock.
   *
   * A kind alone covers, parries, blocks, slips, rolls, sways or checks with the side the
   * blow comes to. `response` plays the author's own movements instead.
   *
   * @param p The defence and the attack it answers.
   * @returns The defence, in place at `set` and decided at `contact`.
   */
  export function defend(p: IDefend | INamedDefend): IAutoMovieMotionHumanPlay {
    const { kind, clock, response } = p.response === undefined
      ? named(p)
      : staged(p);
    return movement(
      "defend",
      {
        ...Weapon.defend(clock),
        names: { set: kind, end: "recovered" },
      },
      "contact",
      Base.entered(),
      response,
    );

    function staged({ kind, response, ...clock }: IDefend) {
      return { kind, clock, response };
    }

    function named(
      { kind, region = "face", movement = 0.24, hold = 0.15, recovery = 0.35, response: _, ...reaction }: INamedDefend,
    ) {
      return {
        kind,
        clock: { ...reaction, movement, hold, recovery },
        response: fightDefence(kind, reaction.against, region),
      };
    }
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

  /** A blow that brings its own chamber, trunk, feet, speed and seconds, for any body. */
  export interface INamedBlow
    extends
      Pick<IBlow, "target" | "outcome" | "aim" | "stepLimit">,
      fightBlow.IChosen {
    outcome: IBlow["outcome"];

    /** Only a blow of the author's own states its chamber. */
    windup?: never;
  }

  /** A named blow of a hand, which leaves the other glove at the guard. */
  export interface INamedHandBlow extends INamedBlow {
    /** The gloves, in place of an open guard at the height of the ears. */
    gloves?: Gloves;
  }

  export interface IHandBlow extends IBlow {
    gloves: Gloves;
    bend: IAutoMovieMotionHumanReach.IElbow;
  }

  export interface IPunch extends IHandBlow {
    technique: IAutoMovieMotionHumanPunch.Technique;
    hand: Role;
  }

  export interface INamedPunch
    extends INamedHandBlow, Pick<IPunch, "technique" | "hand"> {}

  export interface IClose extends IBlow {
    technique: IAutoMovieMotionHumanCloseStrike.Technique;
    arm: Role;
  }

  export interface INamedClose
    extends INamedBlow, Pick<IClose, "technique" | "arm"> {}

  export interface IKick extends IBlow {
    technique: IAutoMovieMotionHumanKick.Technique;
    leg: Role;
  }

  export interface INamedKick
    extends INamedBlow, Pick<IKick, "technique" | "leg"> {}

  export interface IFootStrike extends IBlow {
    technique: IAutoMovieMotionHumanFootStrike.Technique;
    leg: Role;
  }

  export interface INamedFootStrike
    extends INamedBlow, Pick<IFootStrike, "technique" | "leg"> {}

  export interface IKnee extends IBlow {
    leg: Role;
  }

  export interface INamedKnee extends INamedBlow, Pick<IKnee, "leg"> {}

  /** Keep the other glove at the guard as the striking hand returns. */
  export function punch(
    { technique, hand, gloves = fightPlaces.GLOVES, ...given }: IPunch | INamedPunch,
  ): IAutoMovieMotionHumanPlay {
    const p = driven(given, technique, hand);
    return blow(
      "punch",
      {
        ...p,
        layers: [
          ...(p.layers ?? []),
          Guard.hold({
            start: "start",
            end: "end",
            hand: hand === "lead" ? "rear" : "lead",
            targets: gloves,
            ...(p.lead === undefined ? {} : { lead: p.lead }),
          }),
        ],
      },
      hand,
      technique === "palmHeel"
        ? "palm"
        : technique === "backfist"
          ? "handBack"
          : "fist",
      technique,
    );
  }

  /** Use the forehead, back of the hand or elbow at close range. */
  export function closeStrike(
    { technique, arm, ...p }: IClose | INamedClose,
  ): IAutoMovieMotionHumanPlay {
    return blow(
      "closeStrike",
      driven(p, technique, arm),
      arm,
      technique === "headbutt"
        ? "forehead"
        : technique === "spinningBackfist"
          ? "handBack"
          : "elbow",
      technique,
    );
  }

  export function knee(
    { leg, ...p }: IKnee | INamedKnee,
  ): IAutoMovieMotionHumanPlay {
    return blow("knee", driven(p, "knee", leg), leg, "knee", "knee");
  }

  export function kick(
    { leg, technique, ...p }: IKick | INamedKick,
  ): IAutoMovieMotionHumanPlay {
    return blow(
      "kick",
      driven(p, technique, leg),
      leg,
      technique === "round" ? "shin" : "ball",
      technique,
    );
  }

  export function footStrike(
    { leg, technique, ...p }: IFootStrike | INamedFootStrike,
  ): IAutoMovieMotionHumanPlay {
    return footBlow(
      p,
      leg,
      technique,
      technique === "hook" ? "hookKick" : technique,
    );
  }

  export function jab(
    props: IHandBlow | INamedHandBlow,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...punch({ ...props, hand: "lead", technique: "straight" }),
      name: "jab",
    };
  }

  export function cross(
    props: IHandBlow | INamedHandBlow,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...punch({ ...props, hand: "rear", technique: "straight" }),
      name: "cross",
    };
  }

  export function leadHook(
    props: IHandBlow | INamedHandBlow,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...punch({ ...props, hand: "lead", technique: "hook" }),
      name: "leadHook",
    };
  }

  export function rearHook(
    props: IHandBlow | INamedHandBlow,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...punch({ ...props, hand: "rear", technique: "hook" }),
      name: "rearHook",
    };
  }

  export function leadUppercut(
    props: IHandBlow | INamedHandBlow,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...punch({ ...props, hand: "lead", technique: "uppercut" }),
      name: "leadUppercut",
    };
  }

  export function rearUppercut(
    props: IHandBlow | INamedHandBlow,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...punch({ ...props, hand: "rear", technique: "uppercut" }),
      name: "rearUppercut",
    };
  }

  export function chainPunch(
    props: IHandBlow | INamedHandBlow,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...punch({ ...props, hand: "lead", technique: "verticalFist" }),
      name: "chainPunch",
    };
  }

  export function rearChainPunch(
    props: IHandBlow | INamedHandBlow,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...punch({ ...props, hand: "rear", technique: "verticalFist" }),
      name: "rearChainPunch",
    };
  }

  export function backfist(
    props: IHandBlow | INamedHandBlow,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...punch({ ...props, hand: "lead", technique: "backfist" }),
      name: "backfist",
    };
  }

  export function hammerfist(
    props: IHandBlow | INamedHandBlow,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...punch({ ...props, hand: "rear", technique: "hammerfist" }),
      name: "hammerfist",
    };
  }

  export function palmHeel(
    props: IHandBlow | INamedHandBlow,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...punch({ ...props, hand: "rear", technique: "palmHeel" }),
      name: "palmHeel",
    };
  }

  export function horizontalElbow(
    props: IBlow | INamedBlow,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...closeStrike({ ...props, arm: "rear", technique: "horizontalElbow" }),
      name: "horizontalElbow",
    };
  }

  export function risingElbow(
    props: IBlow | INamedBlow,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...closeStrike({ ...props, arm: "rear", technique: "risingElbow" }),
      name: "risingElbow",
    };
  }

  export function descendingElbow(
    props: IBlow | INamedBlow,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...closeStrike({ ...props, arm: "rear", technique: "descendingElbow" }),
      name: "descendingElbow",
    };
  }

  /** The supporting foot and its pivot stay with the authored contact windows. */
  export interface ISpin extends Omit<IBlow, "body"> {
    contacts: readonly IAutoMovieMotionHumanBase.ISupportContact<string>[];
    turn: "left" | "right";
  }

  export function spinningElbow(
    props: ISpin | INamedBlow,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...closeStrike({ ...spinning(props), arm: "rear", technique: "spinningElbow" }),
      name: "spinningElbow",
    };
  }

  export function spinningBackfist(
    props: ISpin | INamedBlow,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...closeStrike({ ...spinning(props), arm: "rear", technique: "spinningBackfist" }),
      name: "spinningBackfist",
    };
  }

  export function headbutt(
    props: IBlow | INamedBlow,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...closeStrike({ ...props, arm: "rear", technique: "headbutt" }),
      name: "headbutt",
    };
  }

  export function sideKick(
    props: IBlow | INamedBlow,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...footStrike({ ...props, leg: "lead", technique: "side" }),
      name: "sideKick",
    };
  }

  export function backKick(
    props: IBlow | INamedBlow,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...footStrike({ ...props, leg: "rear", technique: "back" }),
      name: "backKick",
    };
  }

  export function hookKick(
    props: IBlow | INamedBlow,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...footStrike({ ...props, leg: "lead", technique: "hook" }),
      name: "hookKick",
    };
  }

  export function crescentKick(
    props: IBlow | INamedBlow,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...footStrike({ ...props, leg: "rear", technique: "crescent" }),
      name: "crescentKick",
    };
  }

  export function meiaLuaDeFrente(
    props: IBlow | INamedBlow,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...footStrike({ ...props, leg: "rear", technique: "crescent" }),
      name: "meiaLuaDeFrente",
    };
  }

  export function armada(props: ISpin | INamedBlow): IAutoMovieMotionHumanPlay {
    return { ...spinningHookKick(props), name: "armada" };
  }

  export function axeKick(
    props: IBlow | INamedBlow,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...footStrike({ ...props, leg: "rear", technique: "axe" }),
      name: "axeKick",
    };
  }

  export function stomp(props: IBlow | INamedBlow): IAutoMovieMotionHumanPlay {
    return {
      ...footStrike({ ...props, leg: "rear", technique: "stomp" }),
      name: "stomp",
    };
  }

  export function legSweep(
    props: IBlow | INamedBlow,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...footStrike({ ...props, leg: "lead", technique: "sweep" }),
      name: "legSweep",
    };
  }

  export function spinningHookKick(
    props: ISpin | INamedBlow,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...footBlow(spinning(props), "rear", "hook", "spinningHookKick"),
      name: "spinningHookKick",
    };
  }

  export function roundKick(
    props: IBlow | INamedBlow,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...kick({ ...props, leg: "rear", technique: "round" }),
      name: "roundKick",
    };
  }

  export function switchKick(
    props: IBlow | INamedBlow,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...kick({ ...props, leg: "lead", technique: "round" }),
      name: "switchKick",
    };
  }

  export function pushKick(
    props: IBlow | INamedBlow,
  ): IAutoMovieMotionHumanPlay {
    return {
      ...kick({ ...props, leg: "lead", technique: "push" }),
      name: "pushKick",
    };
  }

  export function teep(props: IBlow | INamedBlow): IAutoMovieMotionHumanPlay {
    return {
      ...kick({ ...props, leg: "rear", technique: "push" }),
      name: "teep",
    };
  }

  export function leadKnee(
    props: IBlow | INamedBlow,
  ): IAutoMovieMotionHumanPlay {
    return { ...knee({ ...props, leg: "lead" }), name: "leadKnee" };
  }

  export function rearKnee(
    props: IBlow | INamedBlow,
  ): IAutoMovieMotionHumanPlay {
    return { ...knee({ ...props, leg: "rear" }), name: "rearKnee" };
  }

  export interface IJumpingSideKick extends Omit<
    IBlow,
    "body" | "layers" | "delivery" | "transfer" | "recovery"
  > {
    /** The feet that push off and take the landing. */
    feet: AutoMovieHumanSide | "both";
    /** How high the jump rises. */
    apex: NonNullable<IAutoMovieMotionHumanFlightCourse["apex"]>;
    /** Seconds to absorb the landing into a stand. */
    absorb: number;
  }

  /** A jumping side kick that brings its own push, chamber and landing. */
  export interface INamedJumpingSideKick
    extends
      Omit<INamedBlow, "body" | "layers" | "delivery" | "recovery">,
      Partial<Pick<IJumpingSideKick, "feet" | "apex" | "absorb">> {}

  /**
   * Leave the floor at chamber, strike at the top of the jump and come down.
   *
   * @param p The target and the outcome. The push, half a leg high, the chamber and the
   *   seconds are the kick's own unless given.
   * @returns The kick, decided at `impact`.
   */
  export function jumpingSideKick(
    p: IJumpingSideKick | INamedJumpingSideKick,
  ): IAutoMovieMotionHumanPlay {
    const {
      feet, apex, absorb, preparation, followSeconds, lead, drive: bySide, ...drive
    } = p.windup === undefined ? jumped(p) : { ...p, drive: undefined };
    const launch: IAutoMovieMotionHumanFlightCourse = {
      type: "course",
      start: "support",
      apex,
    };
    const flight = Flight.arc({
      start: "chamber",
      end: "touchdown",
      launch,
      landing: "feet",
    });
    function strike(side: AutoMovieHumanSide): Operand {
      return Weapon.strike({
        ...drive,
        ...bySide?.(side),
        start: "launch",
        windupTime: "chamber",
        time: "impact",
        end: "touchdown",
        ...(drive.follow === 0 ? {} : { throughTime: "through" }),
        effector: { type: "foot", side, point: "heel" },
        limb: side === "left" ? "leftLeg" : "rightLeg",
      });
    }
    return {
      name: "jumpingSideKick",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", operation: "flightTakeoff", name: "push" },
        parts: [
          {
            type: "inputs",
            name: "jump",
            over: ["base"],
            chained: true,
            as: "body",
          },
          { type: "inputs", name: "kick", over: ["base", "body"] },
        ],
        policy: { decisive: "impact" },
      },
      binding: {
        timing: {
          phases: [
            { name: "launch", length: preparation, fixed: true },
            {
              name: "chamber",
              length: { type: "operation", operation: flight, end: "apex" },
              fixed: true,
            },
            { name: "impact", length: followSeconds, fixed: true },
            {
              name: "through",
              fixed: true,
              length: {
                type: "split",
                of: { type: "operation", operation: flight, start: "apex" },
                lead: followSeconds,
                exact: true,
                take: "rest",
              },
            },
            { name: "touchdown", length: absorb },
          ],
          names: { chamber: "side", end: "recovered" },
        },
        operands: {
          push: Flight.takeoff({
            start: "launch",
            time: "chamber",
            feet,
            launch,
          }),
        },
        groups: {
          jump: [flight, Flight.land({ time: "touchdown", end: "end", feet })],
          kick: [
            lead === undefined
              ? Reach.side(
                  Guard.stance("lead"),
                  strike("left"),
                  strike("right"),
                )
              : strike(lead),
          ],
        },
      },
    };
  }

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
        type: "human",
        timing: { type: "input" },
        base: base.type === "entered"
          ? base
          : { type: "input", operation: base.type, name: "stance" },
        parts: [{ type: "inputs", name: "layers", over: ["base"] }],
        policy: { decisive },
      },
      binding: {
        timing,
        groups: { layers },
        ...(base.type === "entered" ? {} : { operands: { stance: base } }),
      },
    };
  }

  function footwork(
    [firstLift, firstSettle, followLift, followSettle]: readonly number[], cue: string, feet: Operand, layers: readonly Operand[],
  ): IAutoMovieMotionHumanPlay {
    return movement(
      "stageBladeFootwork",
      {
        phases: [
          { name: "firstLift", length: firstLift!, fixed: true },
          { name: "firstSettle", length: firstSettle!, fixed: true },
          { name: "followLift", length: followLift!, fixed: true },
          { name: "followSettle", length: followSettle!, fixed: true },
        ],
        names: { [cue]: "propCue" },
      },
      "propCue",
      feet,
      layers,
    );
  }

  function stepped(
    first: AutoMovieHumanSide, firstGoal: Target, followGoal: Target, lift: IAutoMovieMotionHumanBase.IFootwork<string>["lift"],
  ): Operand {
    return Base.footwork<string>({
      start: "start",
      end: "end",
      ...(lift === undefined ? {} : { lift }),
      steps: [
        {
          side: first,
          target: firstGoal,
          point: "sole",
          leave: "firstLift",
          time: "firstSettle",
        },
        {
          side: Side.other(first),
          target: followGoal,
          point: "sole",
          leave: "followLift",
          time: "followSettle",
        },
      ],
    });
  }

  function meet(
    name: string, { blade, side, axis = {
      from: "grip",
      to: "point",
      edge: "edge",
    } }: IBlade, along: number, target: Target, timing: Timing,
    takenBy?: IAutoMovieMotionPerformance.IActionKey,
  ): IAutoMovieMotionHumanPlay {
    return movement(
      name,
      timing,
      "stroke",
      Base.entered({
        require: {
          held: [
            { prop: blade, side, ...(takenBy === undefined ? {} : { takenBy }) },
          ],
        },
      }),
      [
        Custody.tool({
          prop: blade,
          side,
          from: axis.from,
          tip: axis.to,
          ...(axis.edge === undefined ? {} : { edge: axis.edge }),
        }),
        Reach.arm({
          side,
          start: "start",
          stages: [
            {
              type: "goal",
              start: "stroke",
              end: "end",
              goal: {
                effector: { type: "held", prop: blade, axis, along },
                target,
                align: "frame",
                track: "live",
              },
            },
          ],
        }),
      ],
    );
  }

  type Gloves = Guard.IHold<string>["targets"];

  type Surface = "fist" | "handBack" | "palm" | "elbow" | "forehead" | "knee" | "shin" | "heel" | "sole" | "ball";

  /** What a blow plays once a named one has brought its own. */
  type IDriven = Omit<IBlow, "windup" | "through"> & Partial<Pick<IBlow, "windup" | "through">>
    & { drive?: fightBlow.IDelivered["drive"] };

  function driven(
    p: IBlow | INamedBlow,
    form: FightBlowKind,
    role: Role,
  ): IDriven {
    if (p.windup !== undefined) return p;
    const { windup: _, ...chosen } = p;
    return { ...chosen, ...fightBlow(form, role, p) };
  }

  function blow(
    name: string,
    p: IDriven,
    role: Role,
    surface: Surface,
    technique: string,
  ): IAutoMovieMotionHumanPlay {
    const { body, layers = [], preparation, delivery, transfer, followSeconds, recovery, lead, drive: bySide, ...drive } = p;
    const clock = {
      start: "launch",
      windupTime: "chamber",
      time: "impact",
      end: "end",
      ...(drive.follow === 0 ? {} : { throughTime: "through" }),
    };
    function strike(
      side: AutoMovieHumanSide,
      point: Exclude<Surface, "forehead">,
    ): Operand {
      const leg: boolean = point === "knee" || point === "shin" ||
        point === "heel" || point === "sole" || point === "ball";
      const effector: IAutoMovieMotionHumanEffector =
        point === "elbow" || point === "knee" || point === "shin"
          ? { type: point, side }
          : point === "heel" || point === "sole" || point === "ball"
            ? { type: "foot", side, point }
            : { type: "hand", side, surface: point };
      return Weapon.strike({
        ...drive,
        ...bySide?.(side),
        ...clock,
        effector,
        limb: leg
          ? side === "left"
            ? "leftLeg"
            : "rightLeg"
          : side === "left"
            ? "leftArm"
            : "rightArm",
      });
    }
    const deliveryPart: Operand = surface === "forehead"
      ? Weapon.strike({
          ...drive,
          ...bySide?.("right"),
          ...clock,
          effector: { type: "head", point: "forehead" },
        })
      : lead === undefined
        ? Reach.side(
            Guard.stance(role),
            strike("left", surface),
            strike("right", surface),
          )
        : strike(
            role === "lead" ? lead : lead === "left" ? "right" : "left",
            surface,
          );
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

  function footBlow(
    p: IBlow | INamedBlow, leg: Role, technique: IAutoMovieMotionHumanFootStrike.Technique, form: FightBlowKind,
  ): IAutoMovieMotionHumanPlay {
    return blow(
      "footStrike",
      driven(p, form, leg),
      leg,
      technique === "crescent" || technique === "stomp" || technique === "sweep"
        ? "sole"
        : "heel",
      technique,
    );
  }

  /** Face away at chamber and complete a full turn at impact. */
  function spinning(props: ISpin | INamedBlow): IBlow | INamedBlow {
    // A named spin turns with its own blow.
    if (props.windup === undefined) return props;
    const { contacts, turn, ...p } = props;
    return {
      ...p,
      body: Base.support({
        contacts,
        balance: "free",
        ends: "standing",
        keys: [
          {
            time: "chamber",
            posture: { trunk: { yaw: turn === "left" ? 180 : -180 } },
          },
          {
            time: "impact",
            posture: { trunk: { yaw: turn === "left" ? 360 : -360 } },
          },
        ],
      }),
    };
  }
  function jumped(
    { windup: _, feet = "both", apex = {
      type: "leg-length",
      share: 0.5,
    }, absorb = 0.35, ...p }: INamedJumpingSideKick,
  ) {
    const { body, layers, delivery, recovery, recourse, preparation, ...kick } = fightBlow(
      "side",
      "lead",
      p,
    );
    return {
      ...p,
      ...kick,
      feet,
      apex,
      absorb,
      preparation: p.preparation ?? 0.2,
    };
  }
}
