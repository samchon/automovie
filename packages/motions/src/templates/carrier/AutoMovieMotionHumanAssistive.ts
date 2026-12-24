import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanTemplateParams,
} from "@automovie/interface";

import { CANE_WALK_STYLE } from "../../internal/assistive/CANE_WALK_STYLE";
import { caneWalk } from "../../internal/assistive/caneWalk";
import { drivenBeat } from "../../internal/work/drivenBeat";
import { workPlay } from "../../internal/work/workPlay";
import { AutoMovieMotionHumanMechanism as Mechanism } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanMechanism";
import { AutoMovieMotionHumanBase as Base } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanTrunk as Trunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach as Reach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../primitives/human/body/AutoMovieMotionHumanSide";

type Phase = IAutoMovieMotionHumanPhases.IPhase<string>;
type Operand = IAutoMovieMotionHumanOperand<string>;
type Arm = Parameters<typeof Reach.both<string>>[0]["left"];
type Contact = IAutoMovieMotionHumanBase.ISupportContact<string>;
type Key = IAutoMovieMotionHumanBase.ISupportKey<string>;

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

const { other } = AutoMovieMotionHumanSide;

/** Getting about by oneself with a wheelchair or a long white cane. */
export namespace AutoMovieMotionHumanAssistive {
  /** A walk behind a long cane that sweeps the floor ahead. */
  export interface ISweepWalk extends IAutoMovieMotionHumanTemplateParams {
    /** The long cane, held by its `grip` as the play begins. */
    readonly cane: string;

    /** The hand that holds it. */
    readonly hand: AutoMovieHumanSide;

    /**
     * How the tip goes from side to side: over the floor all the way, or in a low arc that
     * touches it at both ends.
     */
    readonly technique: "constantContact" | "twoPointTouch";

    /** The foot of the first step. */
    readonly lead: AutoMovieHumanSide;

    /**
     * Where the walker is as each step lands: the floor midway between the feet, +Y up and
     * +Z the way walked. The feet land to either side in turn. Give the last place twice to
     * end with the feet together.
     *
     * @minItems 1
     */
    readonly steps: readonly IAutoMovieMotionFrameTarget[];

    /**
     * Metres the tip is ahead of the walker's middle. It follows from the length of the
     * cane, so it is the author's.
     *
     * @exclusiveMinimum 0
     */
    readonly aheadMetres: number;

    /** The margin of the sweep past the shoulders, the arc and the steps; `CANE_WALK` when absent. */
    readonly style?: caneWalk.IStyle;

    /** A riser or an edge that the tip taps twice after the last step; none when absent. */
    readonly probe?: {
      /** Where the tip taps, with +Y out of the surface. */
      readonly target: IAutoMovieMotionFrameTarget;

      /** Metres the tip leaves it between the taps. */
      readonly liftMetres: number;

      /** Seconds to the first tap, and again from there to the second. @exclusiveMinimum 0 */
      readonly seconds: number;
    };

    readonly seconds: {
      /** Seconds to bring the tip down to its first side. @exclusiveMinimum 0 */
      readonly ready: number;

      /** Seconds from one landing to the next. @exclusiveMinimum 0 */
      readonly step: number;

      /** Seconds after the last landing or tap. @exclusiveMinimum 0 */
      readonly settle: number;
    };
  }

  /** How `whiteCaneSweepWalk` goes. */
  export const CANE_WALK = CANE_WALK_STYLE;

  /**
   * Walk with a long white cane, whose tip is on the left as the right foot lands and on
   * the right as the left foot lands.
   *
   * Foot `k` leaves at `leave<k>`, the tip crosses the middle at `cross<k>` and both arrive
   * at `strike<k>`. A probe publishes `tap1`, `lift` and `tap2`. The cane bears no weight;
   * for a cane to lean on, use `AutoMovieMotionHumanLocomotion.aidWalk`.
   *
   * @param props The cane, the hand, the technique, the steps and the seconds.
   * @returns The play. The cane stays in the hand at its end.
   */
  export function whiteCaneSweepWalk(
    props: ISweepWalk,
  ): IAutoMovieMotionHumanPlay {
    const { technique, style = CANE_WALK_STYLE, ...walk } = props;
    return caneWalk({
      ...walk,
      style,
      touching: technique === "twoPointTouch",
    });
  }

  /** What the rider of a self-propelled wheelchair does with the hands. */
  export type IWheelchair = IPropel | ITurn | IWheelLocks;

  /** Both rims are pushed together. */
  export interface IPropel extends IStrokes {
    readonly mode: "propel";
  }

  /** One rim is pushed and the other one checked or drawn back. */
  export interface ITurn extends IStrokes {
    readonly mode: "turn";

    /** The side the chair turns to; the hand of the other side pushes. */
    readonly toward: AutoMovieHumanSide;

    /**
     * What the hand on the inside of the turn does.
     *
     * - `brake`: it holds its rim still, so the chair goes round that wheel. Let the
     *   chair's own path have half its track as the radius.
     * - `pull`: it draws its rim back as far as the other one is pushed, so the chair
     *   goes round on the spot. Let the path have next to no radius.
     */
    readonly inner: "brake" | "pull";

    /** Where the inner hand takes its rim, in degrees ahead of the top. */
    readonly grip: number;
  }

  /** The strokes of the hands on the rims of a chair that rolls on a path of its own. */
  export interface IStrokes extends IAutoMovieMotionHumanTemplateParams {
    /** The wheelchair, whose movement turns its rear wheels from the first catch on. */
    readonly wheelchair: string;

    /**
     * Metres from the middle of a handrim to its edge, 0.26 on a stock chair.
     *
     * @exclusiveMinimum 0
     */
    readonly rimRadius: number;

    /**
     * How often the hands push.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly pushes: number;

    /** Pushes in one turn of the rear wheel. */
    readonly perTurn: 1 | 2;

    /**
     * Where a push catches the rim, in degrees ahead of its top; about -30, eleven
     * o'clock, is usual.
     */
    readonly catch: number;

    /**
     * Degrees the hand goes with the rim, less than the wheel turns from one catch to the
     * next; about 90 is usual.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 360
     */
    readonly arc: number;

    /** How the hands come back between two pushes, such as one of {@link RECOVERIES}. */
    readonly recovery: IRecovery;

    /** How far the trunk goes with a push. */
    readonly lean: ILean;

    /**
     * Seconds to the first catch, during which the chair stands.
     *
     * @exclusiveMinimum 0
     */
    readonly reach: number;

    /**
     * Seconds the hands take back to where they were after the last push. The chair may
     * roll on.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  /** The place a hand passes halfway on its way back, from the middle of the rear wheel. */
  export interface IRecovery {
    /** Radii of the rim above the axle; the top of the rim is at 1. */
    readonly up: number;

    /** Radii of the rim ahead of the axle. */
    readonly ahead: number;

    /** Metres outside the rim. */
    readonly out: number;
  }

  /** A lean of the trunk toward the front. */
  export interface ILean {
    /**
     * Degrees.
     *
     * @exclusiveMinimum 0
     */
    readonly angle: number;
  }

  /** The brake levers of a chair that stands are thrown. */
  export interface IWheelLocks extends IAutoMovieMotionHumanTemplateParams {
    readonly mode: "engageLocks" | "releaseLocks";
    readonly wheelchair: string;

    /**
     * Degrees a lever is thrown from free to locked. Leave it to the model's own stop to
     * refuse too many.
     *
     * @exclusiveMinimum 0
     */
    readonly travel: number;

    /** Whether both hands work at once, or one lever after the other from this side on. */
    readonly order: "together" | AutoMovieHumanSide;

    readonly seconds: {
      /** @exclusiveMinimum 0 */
      readonly reach: number;

      /** Seconds of one throw. @exclusiveMinimum 0 */
      readonly throw: number;

      /** Seconds the hand stays on the lever at its stop. @exclusiveMinimum 0 */
      readonly settle: number;

      /** @exclusiveMinimum 0 */
      readonly withdraw: number;
    };
  }

  /**
   * Push oneself along in a wheelchair, turn it, or work its brakes.
   *
   * Enter seated on the chair's `seat` with a sole on each footplate. They stay there.
   *
   * The chair rolls on a path of its own, and the hands go by its rear wheels: push `k`
   * catches the rim at `catch<k>`, goes with the very point it has caught and lets go at
   * `release<k>`, once the wheel has turned through the arc. The hand passes the place
   * of the recovery at `return<k>`. The number of pushes and the length of the path are
   * both the author's: with one push a turn, a chair on 0.6 metre wheels needs one for
   * each 1.9 metres.
   *
   * Work on the brakes publishes `leversHeld`, `leversLocked` and `leversLeft`, or
   * `leversFreed` where they are let off. Where one lever follows the other, `left` and
   * `right` stand for `levers`.
   *
   * @param props The chair, the mode and its strokes or throws.
   * @returns The play. The hands are back at its end.
   */
  export function wheelchairSelfPropel(
    props: IWheelchair,
  ): IAutoMovieMotionHumanPlay {
    switch (props.mode) {
      case "propel":
        return stroked(
          props,
          pushed(props, "left", "forward"),
          pushed(props, "right", "forward"),
          "left",
        );
      case "turn": {
        const outer: AutoMovieHumanSide = other(props.toward);
        const inner: Arm = props.inner === "pull"
          ? pushed({ ...props, catch: props.grip }, props.toward, "backward")
          : braked(props);
        const push: Arm = pushed(props, outer, "forward");
        return outer === "left"
          ? stroked(props, push, inner, outer)
          : stroked(props, inner, push, outer);
      }
      case "engageLocks":
      case "releaseLocks":
        return thrown(props);
    }
  }

  /** Both hands on the rims, by the wheel of the side `clock`. */
  function stroked(
    props: IPropel | ITurn,
    left: Arm,
    right: Arm,
    clock: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanPlay {
    const { mode, wheelchair, pushes, perTurn, arc, lean, reach, withdraw, manner } = props;
    const spun = (
      start: number,
      end: number,
    ): IAutoMovieMotionHumanPhases.Length =>
      ({
        type: "cycle",
        entity: wheelchair,
        cycle: `${clock}Spin`,
        start,
        end,
      });
    const phases: Phase[] = [{ name: "start", length: reach, fixed: true }];
    const leans: Operand[] = [];
    for (let k = 1; k <= pushes; ++k) {
      const caught: number = opening(k, perTurn);
      const released: number = caught + arc / 360;
      const next: number = caught + 1 / perTurn;
      const last: boolean = k === pushes;
      phases.push({ name: `catch${k}`, length: spun(caught, released) });
      if (last)
        phases.push({ name: `release${k}`, length: withdraw, fixed: true });
      else {
        const midway: number = (released + next) / 2;
        phases.push(
          { name: `release${k}`, length: spun(released, midway) },
          { name: `return${k}`, length: spun(midway, next) },
        );
      }
      const after: string = last ? "end" : `catch${k + 1}`;
      leans.push(
        Trunk.lean<string>({
          toward: { type: "heading", azimuth: 0 },
          angle: lean.angle,
          start: `catch${k}`,
          end: after,
          rise: { start: `catch${k}`, end: `release${k}` },
          fall: { start: `release${k}`, end: after },
        }),
      );
    }
    return workPlay({
      name: mode === "propel" ? "wheelchairPropel" : "wheelchairTurn",
      base: riding(wheelchair),
      beats: [
        { phases, operations: [...leans, Reach.both<string>({ left, right })] },
      ],
      decisive: "release1",
      ...(manner === undefined ? {} : { manner }),
    });
  }

  /** The share of a turn of the wheel at which push `k` catches it. */
  function opening(k: number, perTurn: 1 | 2): number {
    return ((k - 1) % perTurn) / perTurn;
  }

  /** One hand that catches the rim, goes with it and comes back, over and over. */
  function pushed(
    props: IStrokes,
    side: AutoMovieHumanSide,
    way: "forward" | "backward",
  ): Arm {
    const { pushes, perTurn } = props;
    const stages: IAutoMovieMotionHumanReach.IStage<string>[] = [];
    for (let k = 1; k <= pushes; ++k) {
      // The wheel has turned since the start, so another point of the rim is there now.
      const turned: number = opening(k, perTurn) * 360;
      stages.push({
        type: "goal",
        start: `catch${k}`,
        end: `release${k}`,
        goal: rimmed(
          props,
          side,
          way === "forward" ? props.catch - turned : props.catch + turned,
        ),
      });
      if (k < pushes) stages.push({
        type: "goal", start: `return${k}`, end: `return${k}`,
        goal: { effector: { type: "hand", side, surface: "grip" }, target: passed(props, side), track: "live" },
      });
    }
    return { side, start: "start", stages, back: "end" };
  }

  /** The inner hand holds one point of a rim that stands. */
  function braked(props: ITurn): Arm {
    return {
      side: props.toward,
      start: "start",
      back: "end",
      stages: [
        {
          type: "goal",
          start: "catch1",
          end: `release${props.pushes}`,
          goal: rimmed(props, props.toward, props.grip),
        },
      ],
    };
  }

  /** The palm on the point of the rim that stood `ahead` degrees before the top at the start. */
  function rimmed(
    { wheelchair, rimRadius }: IStrokes,
    side: AutoMovieHumanSide,
    ahead: number,
  ): IAutoMovieMotionHumanEffectorGoal {
    const rim = site(wheelchair, `${side}Rim`);
    return {
      effector: { type: "hand", side, surface: "grip" }, align: "contact", track: "live",
      target: {
        type: "turn", from: site(wheelchair, "rightRim"), to: site(wheelchair, "leftRim"), degrees: ahead,
        // The rims count their edge from the top on the left and from the floor on the right.
        of: {
          type: "offset", of: { type: "ring", of: rim, share: side === "left" ? 0 : 0.5, radius: rimRadius },
          // +Z out of the chair, the way the fingers lie over the rim.
          transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } },
        },
      },
      freedom: { type: "cylinder", axis: { x: 1, y: 0, z: 0 } },
    };
  }

  /** A place beside the wheel that goes with the chair and not with the wheel. */
  function passed(
    { wheelchair: entity, rimRadius, recovery: { up, ahead, out } }: IStrokes,
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionFrameTarget {
    const rim = site(entity, `${side}Rim`);
    return {
      type: "proportional",
      of: { type: "root", entity },
      axes: "of",
      x: { from: rim, metres: side === "left" ? out : -out },
      y: { from: rim, metres: up * rimRadius },
      z: { from: rim, metres: ahead * rimRadius },
    };
  }

  function thrown(props: IWheelLocks): IAutoMovieMotionHumanPlay {
    const { mode, wheelchair, travel, order, seconds, manner } = props;
    const engage: boolean = mode === "engageLocks";
    const done: string = engage ? "Locked" : "Freed";
    const lever = (side: AutoMovieHumanSide) => ({
      hand: side,
      articulation: `${side}WheelLock`,
      handle: `${side}WheelLockGrip`,
    });
    const reached = (
      side: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanEffectorGoal => ({
      effector: { type: "hand", side, surface: "grip" },
      target: site(wheelchair, `${side}WheelLockGrip`),
      track: "live",
    });
    const beat = (
      name: string,
      side: AutoMovieHumanSide,
      from: string,
      after: string,
      both: boolean,
    ) => {
      const { phases, operations } = drivenBeat(
        {
          name,
          prop: wheelchair,
          ...lever(side),
          ...(both ? { also: lever(other(side)) } : {}),
          reach: seconds.reach,
          settle: seconds.settle,
          withdraw: seconds.withdraw,
          travels: [
            {
              name: `${name}${done}`,
              travel: engage ? travel : "rest",
              seconds: seconds.throw,
            },
          ],
        },
        from,
        after,
      );
      return { phases, operations: [
        // As far down as the levers ask, and up again as they are let go.
        Trunk.lean<string>({
          start: from, end: after, within: (both ? SIDES : [side]).map(reached),
          rise: { start: from, end: `${name}Held` }, fall: { start: `${name}Left`, end: after },
        }),
        ...operations,
      ] };
    };
    const base = riding(wheelchair);
    const rest = manner === undefined ? {} : { manner };
    if (order === "together")
      return workPlay({ name: mode, base, beats: [beat("levers", "left", "start", "end", true)], decisive: `levers${done}`, ...rest });
    const second: AutoMovieHumanSide = other(order);
    return workPlay({
      name: mode,
      base,
      decisive: `${second}${done}`,
      ...rest,
      beats: [
        beat(order, order, "start", second, false),
        beat(second, second, second, "end", false),
      ],
    });
  }

  /** The seated body and both soles go with the chair. */
  function riding(wheelchair: string): Operand {
    return Base.ride<string>({
      site: site(wheelchair, "seat"),
      posture: "seat",
      share: 0,
      feet: {
        left: site(wheelchair, "leftFootplate"),
        right: site(wheelchair, "rightFootplate"),
      },
    });
  }

  /**
   * Three ways back from a push, named by what the hand draws from the side. The shares of
   * the rim and the metres beside it are authored choices.
   */
  export const RECOVERIES = {
    /** Below the rim, the way that spares the shoulder. */
    semicircular: { up: 0.45, ahead: 0.3, out: 0.06 },
    /** Back along the rim. */
    arc: { up: 1.05, ahead: 0.2, out: 0.03 },
    /** Over the rim. */
    singleLoop: { up: 1.45, ahead: 0.1, out: 0.04 },
  } as const satisfies Record<string, IRecovery>;

  /** A move from one seat to the next beside it. */
  export interface ITransfer extends IAutoMovieMotionHumanTemplateParams {
    /** The wheelchair. Its wheels are locked; see {@link wheelchairSelfPropel}. */
    readonly wheelchair: string;

    /** Whether the wheelchair is left or gained. */
    readonly direction: "outOfChair" | "intoChair";

    /**
     * The side the hips go to. The arm of that side reaches ahead to the new seat, so an
     * armrest of the wheelchair there must be out of the way.
     */
    readonly transferSide: AutoMovieHumanSide;

    readonly destination: IDestination;

    /** Metres the hips rest behind the front edge of the seat they leave, once drawn forward. */
    readonly edge: number;

    /** Where the soles bear on the floor from before the lift until after the landing. */
    readonly stance: Readonly<Record<AutoMovieHumanSide, IAutoMovieMotionFrameTarget>>;

    /** Metres a sole is lifted on its way. */
    readonly lift: number;

    /**
     * The feet swing their footplates out before they leave them. Absent on the way in, and
     * where the plates are out already.
     */
    readonly footplates?: ISwing;

    readonly posture: ITransferPosture;
    readonly seconds: ITransferSeconds;
  }

  /** The footplates of a chair with `swingAwayFootplates` go outward under the soles. */
  export interface ISwing {
    /** @exclusiveMinimum 0 */
    readonly degrees: number;

    /** @exclusiveMinimum 0 */
    readonly seconds: number;
  }

  /** The other seat: a bed, a chair, a toilet or the seat of a car. */
  export interface IDestination {
    /** The middle of its front edge, with +Y up and +Z where the sitter faces. */
    readonly seat: IAutoMovieMotionFrameTarget;

    /** Where a palm bears on it: beyond the hips on the way there, beside them on the way back. */
    readonly hand: IAutoMovieMotionFrameTarget;
  }

  /** The postures of a move to the left; one to the right takes their reflection. */
  export interface ITransferPosture {
    /** The trunk low over the knees with the hips still on the seat. */
    readonly forward: Posture;

    /** The hips just clear of the seat and between the two, the head low and to the other side. */
    readonly lifted: Posture;

    /** Upright on the new seat. */
    readonly seated: Posture;
  }

  export interface ITransferSeconds {
    /** Seconds each foot takes to its place. @exclusiveMinimum 0 */
    readonly step: number;

    /** Seconds the hips slide to the front of the seat. @exclusiveMinimum 0 */
    readonly scoot: number;

    /** Seconds the hands take to their places with the trunk going down. @exclusiveMinimum 0 */
    readonly brace: number;

    /** Seconds the arms press before the hips come off. @exclusiveMinimum 0 */
    readonly press: number;

    /** Seconds from the lift to halfway across, and again from there to the seat. @exclusiveMinimum 0 */
    readonly pivot: number;

    /** Seconds the weight comes down on the new seat. @exclusiveMinimum 0 */
    readonly settle: number;

    /** Seconds the hands leave and the trunk comes up. @exclusiveMinimum 0 */
    readonly rise: number;
  }

  /**
   * Go from a wheelchair to the seat beside it, or back, on one's own arms and feet.
   *
   * Enter seated on the seat that is left, with the hands free. On the way out the soles
   * leave their footplates, which they may first swing aside; on the way in they come to
   * rest on them.
   *
   * It publishes `planted` when both soles are on the floor, `forward` at the edge of the
   * seat, `braced`, `lifted`, `across` in the middle, `landed`, `settled` and, on the way
   * in, `<side>Rested` for each foot. Both palms and both soles bear from `braced` to
   * `settled` and share the weight. Lock the wheels beforehand: the play does not ask
   * whether they are.
   *
   * @param props The two seats, the places of hands and feet, the postures and the seconds.
   * @returns The play, which ends seated on the other seat.
   */
  export function wheelchairIndependentTransfer(
    props: ITransfer,
  ): IAutoMovieMotionHumanPlay {
    const { wheelchair, direction, transferSide, destination, edge, stance, lift, footplates, posture, seconds, manner } = props;
    const out: boolean = direction === "outOfChair";
    const chair: IAutoMovieMotionFrameTarget = site(wheelchair, "seat");
    const [from, to] = out
      ? [chair, destination.seat]
      : [destination.seat, chair];
    const chairHand: AutoMovieHumanSide = out
      ? other(transferSide)
      : transferSide;
    const phases: Phase[] = [];
    const work: Operand[] = [];
    const contacts: Contact[] = [
      {
        effector: { type: "pelvis" },
        end: "forward",
        travel: { type: "glide" },
      },
      {
        effector: { type: "pelvis" },
        target: behind(from, edge),
        start: "forward",
        end: "lifted",
      },
      { effector: { type: "pelvis" }, target: to, start: "landed" },
    ];
    // The foot on the side of the new seat goes first.
    const feet: readonly AutoMovieHumanSide[] = [
      transferSide,
      other(transferSide),
    ];
    if (footplates !== undefined) {
      phases.push(
        { name: "start", length: footplates.seconds },
        { name: "swung", length: seconds.step },
      );
      for (const side of SIDES) work.push(Mechanism.drive<string>({
        prop: wheelchair, articulation: side === "left" ? "footplateHingeLeft" : "footplateHingeRight",
        keys: [{ time: "start", travel: 0 }, { time: "swung", travel: footplates.degrees }],
      }));
    } else phases.push({ name: "start", length: seconds.step });
    const leaves: string = footplates === undefined ? "start" : "swung";
    phases.push({ name: "firstPlanted", length: seconds.step });
    for (const [i, side] of feet.entries()) {
      const effector: Contact["effector"] = { type: "foot", side };
      const rested: string = `${side}Rested`;
      contacts.push(
        {
          effector,
          end: i === 0 ? leaves : "firstPlanted",
          ...(footplates !== undefined ? { target: site(wheelchair, `${side}Footplate`) } : {}),
        },
        {
          effector,
          target: stance[side],
          start: i === 0 ? "firstPlanted" : "planted",
          lift,
          ...(out ? {} : { end: i === 0 ? "settledUp" : `${feet[0]}Rested` }),
        },
        ...(out ? [] : [{ effector, target: site(wheelchair, `${side}Footplate`), start: rested, lift }]),
      );
    }
    for (const side of SIDES) contacts.push({
      effector: { type: "hand", side }, start: "braced", end: "settled",
      target: side === chairHand ? site(wheelchair, `${side}Arm`) : destination.hand,
    });
    phases.push(
      { name: "planted", length: seconds.scoot },
      { name: "forward", length: seconds.brace },
      { name: "braced", length: seconds.press },
      { name: "lifted", length: seconds.pivot },
      { name: "across", length: seconds.pivot },
      { name: "landed", length: seconds.settle },
      { name: "settled", length: seconds.rise },
    );
    // The postures are stated for a move to the left.
    const mirrored: boolean = transferSide === "right";
    const keys: Key[] = [
      { time: "start", posture: "entered", stop: true },
      { time: "forward", posture: "entered", stop: true },
      { time: "braced", posture: posture.forward, mirrored, stop: true },
      { time: "lifted", posture: posture.forward, mirrored },
      { time: "across", posture: posture.lifted, mirrored },
      {
        time: "landed",
        posture: posture.forward,
        mirrored,
        facing: to,
        stop: true,
      },
      {
        time: "settled",
        posture: posture.forward,
        mirrored,
        facing: to,
        stop: true,
      },
    ];
    if (out)
      keys.push({ time: "end", posture: posture.seated, mirrored, facing: to, stop: true });
    else {
      phases.push(
        { name: "settledUp", length: seconds.step, event: false },
        { name: `${feet[0]!}Rested`, length: seconds.step },
        { name: `${feet[1]!}Rested`, length: seconds.settle },
      );
      keys.push({
        time: "settledUp",
        posture: posture.seated,
        mirrored,
        facing: to,
        stop: true,
      });
    }
    return workPlay({
      name: "wheelchairTransfer",
      base: Base.support<string>({
        contacts,
        keys,
        balance: "static",
        ends: "seated",
      }),
      beats: [{ phases, operations: work }],
      decisive: "landed",
      ...(manner === undefined ? {} : { manner }),
    });
  }

  type Posture = IAutoMovieMotionHumanBase.ISupportKey["posture"];

  /** The seat's own frame, this far behind its front edge. */
  function behind(
    of: IAutoMovieMotionFrameTarget,
    metres: number,
  ): IAutoMovieMotionFrameTarget {
    return { type: "proportional", of, axes: "of", z: { metres: -metres } };
  }

  /**
   * One way to move across. The slants of the trunk and the bend of the knees that carry the
   * hips over are authored choices. The hips and the ankles, and the knees on a seat, are not
   * stated: they follow from the two seats, the places of the soles and the mover's own legs.
   *
   * @todo Waits for a support fit that takes an angle a posture leaves out from the contacts
   *   alone. Until then it starts from the angle the play was entered with, and an ankle can
   *   pay for a hip.
   */
  export const TRANSFER = {
    posture: {
      forward: { pitch: 35, joints: { spine: [20, 0, 0], neck: { flexion: -5 } } },
      lifted: {
        pitch: 48, joints: { spine: [18, 8, 0], neck: { flexion: -5 }, leftLowerLeg: { flexion: 80 }, rightLowerLeg: { flexion: 80 } },
      },
      // The hands have left their places, so the arms hang.
      seated: {
        pitch: 0,
        joints: { leftUpperArm: [0, 5, 0], rightUpperArm: [0, 5, 0], leftLowerArm: { flexion: 12 }, rightLowerArm: { flexion: 12 } },
      },
    },
    seconds: { step: 0.6, scoot: 0.9, brace: 0.9, press: 0.4, pivot: 0.6, settle: 0.5, rise: 0.9 },
  } as const satisfies { posture: ITransferPosture; seconds: ITransferSeconds };

  function site(entity: string, name: string): IAutoMovieMotionFrameTargetSite {
    return { type: "site", entity, site: name };
  }
}
