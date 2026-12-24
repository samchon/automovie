import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { besides } from "../../internal/gesture/besides";
import type { IRideMove } from "../../internal/transit/IRideMove";
import { RIDE_MOVES } from "../../internal/transit/RIDE_MOVES";
import { movedLoad } from "../../internal/transit/movedLoad";
import { passage } from "../../internal/transit/passage";
import type { IWorkBeat } from "../../internal/work/IWorkBeat";
import { drivenBeat } from "../../internal/work/drivenBeat";
import { pressedBeat } from "../../internal/work/pressedBeat";
import { workPlay } from "../../internal/work/workPlay";
import { AutoMovieMotionHumanCustody as Custody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip as Grip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanMechanism as Mechanism } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanMechanism";
import { AutoMovieMotionHumanLook as Look } from "../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanBase as Base } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach as Reach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../primitives/human/body/AutoMovieMotionHumanSide";

type Operand = IAutoMovieMotionHumanOperand<string>;
type Phase = IAutoMovieMotionHumanPhases.IPhase<string>;

const WORLD: IAutoMovieMotionFrameTarget = {
  type: "world",
  transform: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
};

/** Passengers and their luggage: in and out of a vehicle, standing in it, and a wheeled suitcase. */
export namespace AutoMovieMotionHumanTransit {
  /** The parameters of {@link boardAndAlightTransit}. */
  export type IPassage = IBus | IRail | IElevator;

  /** The way on foot. It leads in or out by where its places are. */
  export interface IWay extends IAutoMovieMotionHumanTemplateParams {
    /**
     * Where each foot goes, in order: before the sill, over it, along the aisle and, for a
     * turn, round on the spot. Give each place at the height of its own floor.
     *
     * @minItems 1
     */
    readonly steps: readonly passage.IStep[];

    /**
     * Metres a foot is lifted on its way; more than any riser or sill it goes over.
     *
     * @exclusiveMinimum 0
     */
    readonly lift: number;

    /** What the eyes go to on the way, such as the gap at the sill; they are free when absent. */
    readonly looks?: readonly {
      readonly target: IAutoMovieMotionFrameTarget;
      readonly recruit: IAutoMovieMotionHumanGaze.Recruit;

      /** The look begins as this step leaves and ends as step `until` lands, counted from 1. */
      readonly from: number;
      readonly until: number;
    }[];

    /** A bar held on the way; the hands are free when absent. */
    readonly rail?: {
      readonly prop: string;
      readonly site: string;
      readonly hand: AutoMovieHumanSide;

      /** Where along the bar, a share from 0 to 1; its middle when absent. */
      readonly along?: number;

      /** The hand goes for it with this step, and holds it as the step lands. */
      readonly from: number;

      /** The hand lets go as this step lands, a later one. */
      readonly until: number;
    };

    readonly seconds: passage.ISeconds;
  }

  /** Through the door of a bus. */
  export interface IBus extends IWay {
    readonly vehicleType: "bus";

    /** The fare is paid on the way; it is not when absent. */
    readonly fare?: {
      /** What touches the reader: a flat palm, or a card or phone that the hand holds. */
      readonly by: "palm" | { readonly prop: string; readonly site: string };
      readonly hand: AutoMovieHumanSide;

      /** The face of the reader, +Y out of it. */
      readonly reader: IAutoMovieMotionFrameTarget;

      /** The step after which the passenger stops for it, counted from 1. */
      readonly after: number;

      /** Seconds to the reader. @exclusiveMinimum 0 */
      readonly reach: number;

      /** Seconds on the reader. @exclusiveMinimum 0 */
      readonly dwell: number;
    };
  }

  /** Over the gap between a platform and a carriage. */
  export interface IRail extends IWay {
    readonly vehicleType: "rail";
  }

  /** Into or out of a lift. */
  export interface IElevator extends IWay {
    readonly vehicleType: "elevator";

    /** The button on the landing, pressed first; none when absent. */
    readonly call?: IButton;

    /** The leaves of the door, which this action opens; they stand open when absent. */
    readonly doors?: {
      readonly prop: string;

      /** @minItems 1 */
      readonly leaves: readonly { readonly articulation: string; readonly travel: number }[];

      /** Seconds until they open. @exclusiveMinimum 0 */
      readonly wait: number;

      /** Seconds they open. @exclusiveMinimum 0 */
      readonly open: number;

      /** Whether they shut behind the passenger, while the hand comes back from the floor button. */
      readonly shut?: true;
    };

    /** The button of the floor, pressed after the last step; none when absent. */
    readonly floor?: IButton;
  }

  export interface IButton {
    readonly prop: string;

    /** The site and the joint of the button, which have one name. */
    readonly button: string;
    readonly hand: AutoMovieHumanSide;

    /** Metres it goes in. @exclusiveMinimum 0 */
    readonly travel: number;

    readonly seconds: {
      /** @exclusiveMinimum 0 */
      readonly reach: number;

      /** @exclusiveMinimum 0 */
      readonly press: number;

      /** @exclusiveMinimum 0 */
      readonly withdraw: number;
    };
  }

  /**
   * Go in or out through the door of a bus, a train or a lift.
   *
   * Step `k` lands at `step<k>`. A fare is `tapped` and the walk goes on. In a lift the call
   * button is down at `call1`, the door starts to open at `doorsOpening`, the first foot leaves at
   * `entering` and the floor button is down at `floor1`. The vehicle stands still.
   *
   * @param props The kind of vehicle, the places of the feet and what the hands do.
   * @returns The play. It ends on the last places of the feet.
   */
  export function boardAndAlightTransit(
    props: IPassage,
  ): IAutoMovieMotionHumanPlay {
    switch (props.vehicleType) {
      case "bus": {
        const { fare } = props;
        return passed(
          props,
          fare === undefined
            ? []
            : [
                {
                  after: fare.after,
                  seconds: fare.reach,
                  timed: [{ name: "tapped", length: fare.dwell }],
                },
              ],
          (way) =>
            fare === undefined ? [] : [tapped(fare, way, props.steps.length)],
        );
      }
      case "rail":
        return passed(props, [], () => []);
      case "elevator":
        return lifted(props);
    }
  }

  /** The parameters of {@link standRideWithStrapOrPole}. */
  export interface IStandRide extends IAutoMovieMotionHumanTemplateParams {
    readonly vehicle: string;

    /** The strap, pole or rail that is held, one of the vehicle's own. */
    readonly support: {
      readonly site: string;
      readonly hand: AutoMovieHumanSide;

      /** Where along it, a share from 0 to 1; its middle when absent. */
      readonly along?: number;
    };

    /**
     * The feet take a wide stance first, one ahead of the other. Give the places on the
     * vehicle, so that they go along with it.
     *
     * @minItems 1
     */
    readonly stance: readonly passage.IStep[];

    /** Metres a foot is lifted. @exclusiveMinimum 0 */
    readonly lift: number;

    /** Degrees from the passenger's facing to the way the vehicle goes, positive to the left. */
    readonly way: number;

    /**
     * How the body answers the vehicle, in order, such as one of {@link RIDES}. Time it to
     * the movement of the vehicle; nothing here reads that movement.
     */
    readonly moves: readonly IRideMove[];

    readonly seconds: passage.ISeconds & {
      /** Seconds the hand takes to come down at last; it holds on past the end when absent. */
      readonly letGo?: number;
    };
  }

  function passed(
    props: IWay, stops: readonly passage.IStop[], more: (
      way: passage.IPassage,
    ) => readonly Operand[],
  ): IAutoMovieMotionHumanPlay {
    const way: passage.IPassage = passage(
      { name: "step", steps: props.steps, stops, seconds: props.seconds },
      "start",
    );
    return stepped(props, way, [
      {
        phases: way.phases,
        operations: [...accompanied(props, way), ...more(way)],
      },
    ]);
  }

  function stepped(
    props: IWay,
    way: passage.IPassage,
    beats: readonly IWorkBeat[],
  ): IAutoMovieMotionHumanPlay {
    return workPlay({
      ...sharedOf(props),
      name: "boardAndAlightTransit",
      beats,
      decisive: way.landed(props.steps.length),
      base: Base.footwork<string>({
        start: "start",
        end: "end",
        lift: props.lift,
        steps: way.footfalls,
      }),
    });
  }

  /** What the eyes and the hand on the bar do on the way. */
  function accompanied(
    { looks = [], rail, steps }: IWay,
    way: passage.IPassage,
  ): readonly Operand[] {
    return [
      ...looks.map(({ target, recruit, from, until }) => Look.at<string>({
        target, recruit, start: way.leaving(from - 1), end: way.landed(until),
      })),
      ...(rail === undefined ? [] : [Grip.on<string>({
        target: { type: "site", entity: rail.prop, site: rail.site }, side: rail.hand, take: false,
        ...(rail.along === undefined ? {} : { along: rail.along }),
        start: way.leaving(rail.from - 1), time: way.landed(rail.from), release: way.landed(rail.until), back: after(way, rail.until, steps.length),
      })]),
    ];
  }

  /** The landing after a step, or the end after the last one. */
  function after(way: passage.IPassage, k: number, count: number): string {
    return k >= count ? "end" : way.landed(k + 1);
  }

  function tapped(
    fare: NonNullable<IBus["fare"]>,
    way: passage.IPassage,
    count: number,
  ): Operand {
    const { by, hand, reader } = fare;
    const goal: IAutoMovieMotionHumanEffectorGoal = {
      effector: by === "palm"
        ? { type: "hand", side: hand, surface: "palm" }
        : { type: "held", ...by },
      target: reader,
      align: "contact",
    };
    return Reach.arm<string>({
      side: hand,
      start: way.landed(fare.after),
      back: after(way, fare.after, count),
      ...(by === "palm" ? { shape: "flat" } : {}),
      stages: [
        {
          type: "goal",
          start: "tapped",
          end: way.leaving(fare.after),
          touch: true,
          goal,
        },
      ],
    });
  }

  function lifted(props: IElevator): IAutoMovieMotionHumanPlay {
    const { call, doors, floor, steps, seconds } = props;
    // Whatever comes first begins at the start.
    const entering: string = call === undefined && doors === undefined
      ? "start"
      : "entering";
    const waiting: string = call === undefined ? "start" : "waiting";
    const way: passage.IPassage = passage(
      { name: "step", steps, seconds },
      entering,
    );
    const pressed = (
      name: string,
      { prop, button, hand, travel, seconds: { reach, press, withdraw } }: IButton,
      from: string,
      to: string,
    ): IWorkBeat =>
      pressedBeat(
        {
          name,
          prop,
          hand,
          digit: "indexTip",
          keys: [button],
          travel,
          reach,
          dwell: press,
          gap: press,
          withdraw,
        },
        from,
        to,
      );
    return stepped(props, way, [
      ...(call === undefined ? [] : [pressed("call", call, "start", doors === undefined ? entering : waiting)]),
      ...(doors === undefined ? [] : [{
        phases: [{ name: waiting, length: doors.wait }, { name: "doorsOpening", length: doors.open }],
        operations: doors.leaves.map(({ articulation, travel }) => Mechanism.drive<string>({
          prop: doors.prop, articulation, keys: [
            { time: "doorsOpening", travel: 0 }, { time: entering, travel, stop: true },
            ...(doors.shut ? [{ time: floor === undefined ? way.landed(steps.length) : "floor1Up", travel, stop: true as const }, { time: "end", travel: 0 }] : []),
          ],
        })),
      }]),
      { phases: way.phases, operations: accompanied(props, way) },
      ...(floor === undefined ? [] : [pressed("floor", floor, "choosing", "end")]),
    ]);
  }

  /**
   * Answers of a standing passenger to an even stretch, to hard braking and to two curves, as
   * degrees of lean and thigh lengths of sinking. One's own answers replace them.
   *
   * @todo Waits for a body that keeps its balance on a support whose own movement carries it.
   *   Then the lean and its instants follow from the vehicle, and an answer states only how
   *   firmly the passenger stands.
   */
  export const RIDES = RIDE_MOVES;

  /**
   * Stand in a vehicle that moves, with one hand on a strap, a pole or a rail.
   *
   * Foot `k` of the stance lands at `stance<k>` and the hand holds from the last of them on.
   * Each move publishes its own name and the instants `Full`, `Eased` and `Over` after it.
   * The head and the other arm stay free for what is laid over the ride.
   *
   * @param props The vehicle, the hold, the stance and the answers to the ride.
   * @returns The play. The feet stay on the vehicle.
   */
  export function standRideWithStrapOrPole(
    props: IStandRide,
  ): IAutoMovieMotionHumanPlay {
    const { vehicle, support, stance, lift, way, moves, seconds } = props;
    const { letGo } = seconds;
    const taken: passage.IPassage = passage(
      { name: "stance", steps: stance, seconds },
      "start",
    );
    const held: string = taken.landed(stance.length);
    const phases: Phase[] = [...taken.phases];
    const steps: IAutoMovieMotionHumanBase.IFootfall<string>[] = [
      ...taken.footfalls,
    ];
    const sink: IAutoMovieMotionHumanBase.ISink<string>[] = [];
    const leans: Operand[] = [];
    for (
      const { name, seconds: { rise, hold, fall, rest }, lean, knees, step } of
      moves
    ) {
      const [full, eased, over] = [
        `${name}Full`,
        `${name}Eased`,
        `${name}Over`,
      ] as const;
      phases.push(
        { name, length: rise },
        { name: full, length: hold },
        { name: eased, length: fall },
        { name: over, length: rest },
      );
      sink.push(
        ...([[name, 0], [full, knees], [eased, knees], [over, 0]] as const).map((
          [time, thigh],
        ) => ({ time, depth: { shares: { thigh } } })),
      );
      leans.push(...besides({
        start: name, reached: full, leave: eased, end: over, lean: { degrees: lean.degrees, azimuth: way + lean.azimuth },
      }));
      if (step !== undefined)
        steps.push({ side: step.side, point: "sole", target: step.to, leave: name, time: full });
    }
    if (letGo !== undefined) phases.push({ name: "letGo", length: letGo });
    const free: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(
      support.hand,
    );
    const play: IAutoMovieMotionHumanPlay = workPlay({
      ...sharedOf(props),
      name: "standRideWithStrapOrPole",
      decisive: held,
      base: Base.footwork<string>({
        on: vehicle,
        start: "start",
        end: "end",
        lift,
        steps,
        ...(sink.length === 0 ? {} : { sink }),
      }),
      beats: [
        {
          phases,
          operations: [
            Grip.on<string>({
              target: { type: "site", entity: vehicle, site: support.site },
              side: support.hand,
              start: "start",
              time: held,
              take: false,
              ...(support.along === undefined ? {} : { along: support.along }),
              ...(letGo === undefined ? {} : { release: "letGo", back: "end" }),
            }),
            ...leans,
          ],
        },
      ],
    });
    return {
      ...play,
      law: {
        ...play.law,
        policy: {
          ...play.law.policy,
          yields: free === "left"
            ? ["head", "leftArm", "leftHand"]
            : ["head", "rightArm", "rightHand"],
        },
      },
    };
  }

  /** The parameters of {@link rollAndLiftSuitcase}. */
  export type ISuitcaseWork = IRollSuitcase | IExtendAndRoll | IStowHandle | IHoist;

  /** A suitcase rolled along by one hand on its drawn out bar. */
  export interface IRollSuitcase extends IRolling {
    readonly mode: "rollOnly";
  }

  /** The bar is drawn out first. */
  export interface IExtendAndRoll extends IRolling {
    readonly mode: "extendAndRoll";

    /** Metres the bar is drawn. @exclusiveMinimum 0 */
    readonly travel: number;

    /** Seconds of the draw. @exclusiveMinimum 0 */
    readonly draw: number;
  }

  export interface IRolling extends IAutoMovieMotionHumanTemplateParams {
    /** A suitcase with a bar `pull` on a slider `telescope`. */
    readonly suitcase: string;
    readonly hand: AutoMovieHumanSide;

    /**
     * How it goes along: trailed behind on two tilted wheels, or upright on four beside the
     * walker.
     */
    readonly wheelStyle: "twoWheelTilt" | "fourWheelSpinner";

    /**
     * Where the origin of the suitcase is while it rolls, and how it is turned, in the frame
     * of the walker's root: +Z ahead, +X left. The tilt and the place that keep its wheels on
     * the floor and behind the heels are the author's.
     *
     * @todo Waits for a pushed load whose wheels are held on the ground. Then the tilt
     *   follows from the hand, the bar and the floor, and only the place is stated.
     */
    readonly rolling: IAutoMovieRigidTransform;

    /** Where it stands at last, in the same frame; it stays as it rolled when absent. */
    readonly parked?: IAutoMovieRigidTransform;

    /** The walk. */
    readonly route: IAutoMovieMotionHumanBase.IRoute;

    /** What the wheels cost the arm. */
    readonly resistance: IAutoMovieMotionHumanCustody.IPushResistance;

    /** Edges on the way, in order, over which the wrist lifts the suitcase; none when absent. */
    readonly bumps?: readonly {
      /** The instant the wrist begins; the suitcase is highest at `<name>Up` and down at `<name>Down`. */
      readonly name: string;

      /** Seconds since the walk began, or since the bump before was over. @exclusiveMinimum 0 */
      readonly after: number;

      /** Metres it is lifted. @exclusiveMinimum 0 */
      readonly lift: number;

      /** Seconds up, and again down. @exclusiveMinimum 0 */
      readonly seconds: number;
    }[];

    readonly seconds: {
      /** Seconds to the bar. @exclusiveMinimum 0 */
      readonly reach: number;

      /** Seconds into the pose in which it rolls. @exclusiveMinimum 0 */
      readonly tilt: number;

      /** Seconds after the last footfall. @exclusiveMinimum 0 */
      readonly settle: number;
    };
  }

  /** The bar is pushed home again. */
  export interface IStowHandle extends IAutoMovieMotionHumanTemplateParams {
    readonly mode: "stowHandle";
    readonly suitcase: string;
    readonly hand: AutoMovieHumanSide;

    readonly seconds: {
      /** @exclusiveMinimum 0 */
      readonly reach: number;

      /** @exclusiveMinimum 0 */
      readonly push: number;

      /** @exclusiveMinimum 0 */
      readonly settle: number;

      /** @exclusiveMinimum 0 */
      readonly withdraw: number;
    };
  }

  /** Both hands lift the suitcase into a boot or a bin. */
  export interface IHoist extends IAutoMovieMotionHumanTemplateParams {
    readonly mode: "hoistToTarget";
    readonly suitcase: string;

    /** The bar of each hand. */
    readonly grips: Readonly<Record<AutoMovieHumanSide, string>>;

    /** How far the hips are lowered as the hands close, in thigh lengths. @minimum 0 */
    readonly squat: number;

    /** Degrees the trunk leans ahead then. @exclusiveMinimum 0 */
    readonly lean: number;

    /**
     * Where the suitcase goes: up before the body, to the opening and flush in its place.
     * It lies free after the last one.
     *
     * @minItems 1
     */
    readonly lifts: readonly movedLoad.IMove[];

    /** Metres a foot is lifted on a step. @exclusiveMinimum 0 */
    readonly stepLift: number;

    /** The lid or door that is shut over it; it stays open when absent. */
    readonly lid?: Pick<drivenBeat.IDriven, "prop" | "articulation" | "handle" | "hand" | "settle" | "withdraw"> & {
      /** Seconds to its handle. @exclusiveMinimum 0 */
      readonly reach: number;

      /** Degrees or metres from where it stands, or `rest` for shut. */
      readonly travel: number | "rest";

      /** Seconds it moves. @exclusiveMinimum 0 */
      readonly seconds: number;
    };

    readonly seconds: {
      /** Seconds down to the bars. @exclusiveMinimum 0 */
      readonly reach: number;

      /** Seconds after the hands let go, where there is no lid. @exclusiveMinimum 0 */
      readonly release: number;
    };
  }

  /**
   * Draw out the bar of a suitcase, roll it along, push the bar home or lift the suitcase
   * into its place.
   *
   * A roll publishes `pullHeld`, `extended` where the bar is drawn, `rolling` and `stopped`,
   * and the hand keeps the bar. A stowed bar is in at `stowed`. A hoist publishes `held`, the
   * names of its lifts and `lidShut`.
   *
   * @param props The mode, the suitcase and where it goes.
   * @returns The play.
   */
  export function rollAndLiftSuitcase(
    props: ISuitcaseWork,
  ): IAutoMovieMotionHumanPlay {
    switch (props.mode) {
      case "rollOnly":
        return rolled(props);
      case "extendAndRoll":
        return rolled(props, props);
      case "stowHandle": {
        const { suitcase, hand, seconds: { reach, push, settle, withdraw } } = props;
        return workPlay({
          ...sharedOf(props),
          name: "rollAndLiftSuitcase",
          decisive: "stowed",
          beats: [
            drivenBeat(
              {
                name: "pull",
                prop: suitcase,
                articulation: "telescope",
                handle: "pull",
                hand,
                reach,
                settle,
                withdraw,
                travels: [{ name: "stowed", travel: "rest", seconds: push }],
              },
              "start",
              "end",
            ),
          ],
        });
      }
      case "hoistToTarget":
        return hoisted(props);
    }
  }

  function rolled(
    props: IRolling,
    drawn?: Pick<IExtendAndRoll, "travel" | "draw">,
  ): IAutoMovieMotionHumanPlay {
    const { suitcase, hand, wheelStyle, rolling, parked = rolling, route, resistance, bumps = [], seconds } = props;
    const standing: IAutoMovieMotionFrameTarget = {
      type: "root",
      entity: suitcase,
    };
    const tilting: string = drawn === undefined ? "pullHeld" : "extended";
    const phases: Phase[] = [
      { name: "start", length: seconds.reach },
      ...(drawn === undefined ? [] : [{ name: "pullHeld", length: drawn.draw }]),
      { name: tilting, length: seconds.tilt },
    ];
    const path: IAutoMovieMotionHumanCustody.IKey<string>[] = [
      { time: "pullHeld", pose: standing },
      ...(drawn === undefined ? [] : [{ time: tilting, pose: standing }]),
      { time: "rolling", pose: rolling },
    ];
    let before: string = "rolling";
    let lead: number = 0;
    for (const { name, after: until, lift, seconds: half } of bumps) {
      phases.push(
        { name: before, length: until, fixed: true },
        { name, length: half, fixed: true },
        { name: `${name}Up`, length: half, fixed: true },
      );
      path.push(
        { time: name, pose: rolling },
        {
          time: `${name}Up`,
          pose: {
            ...rolling,
            position: { ...rolling.position, y: rolling.position.y + lift },
          },
        },
        { time: `${name}Down`, pose: rolling },
      );
      before = `${name}Down`;
      lead += until + 2 * half;
    }
    const walk = {
      type: "operation",
      operation: { type: "input", name: "support" },
    } as const;
    phases.push(
      {
        name: before,
        length: bumps.length === 0
          ? walk
          : { type: "split", of: walk, lead, exact: true, take: "rest" },
        fixed: true,
      },
      { name: "stopped", length: seconds.settle },
    );
    path.push(
      { time: "stopped", pose: rolling },
      { time: "end", pose: parked },
    );
    return workPlay({
      ...sharedOf(props), name: "rollAndLiftSuitcase", decisive: "rolling",
      base: Base.travel<string>({ ...route, start: "rolling", end: "stopped" }),
      beats: [{
        phases,
        operations: [
          ...(drawn === undefined ? [] : [Mechanism.drive<string>({
            prop: suitcase, articulation: "telescope",
            keys: [{ time: "pullHeld", travel: 0 }, { time: "extended", travel: drawn.travel, stop: true }],
          })]),
          Custody.push<string>({
            carrier: suitcase, handles: [{ side: hand, site: "pull" }], direction: wheelStyle === "twoWheelTilt" ? "drag" : "push",
            resistance, frame: { type: "root" }, path, set: "start", start: "pullHeld", end: "end",
          }),
        ],
      }],
    });
  }

  function hoisted(props: IHoist): IAutoMovieMotionHumanPlay {
    const { suitcase, grips, squat, lean, lifts, stepLift, lid, seconds } = props;
    const last: string = lifts[lifts.length - 1]!.name;
    const moved: movedLoad.IMoved = movedLoad(lifts, "held", seconds.release);
    return workPlay({
      ...sharedOf(props), name: "rollAndLiftSuitcase", decisive: last,
      base: Base.footwork<string>({
        start: "start", end: "end", lift: stepLift, steps: moved.steps,
        sink: [{ time: "start", depth: { shares: { thigh: 0 } } }, { time: "held", depth: { shares: { thigh: squat } } }, ...moved.sink],
      }),
      beats: [
        {
          // A lid takes over the last phase, in which the hands would come back.
          phases: [{ name: "start", length: seconds.reach }, ...(lid === undefined ? moved.phases : moved.phases.slice(0, -1))],
          operations: [
            Custody.share<string>({
              prop: suitcase, frame: WORLD, approach: "together",
              holders: (["left", "right"] as const).map((side) => ({ side, site: grips[side], start: "held", end: last })),
              path: [{ time: "held", pose: { type: "root", entity: suitcase } }, ...moved.path],
            }),
            ...besides({ reached: "held", leave: "held", end: lifts[0]!.name, lean }),
          ],
        },
        ...(lid === undefined ? [] : [lidded(lid, last)]),
      ],
    });
  }

  function lidded(
    { travel, seconds, ...lid }: NonNullable<IHoist["lid"]>,
    from: string,
  ): IWorkBeat {
    return drivenBeat(
      { ...lid, name: "lid", travels: [{ name: "lidShut", travel, seconds }] },
      from,
      "end",
    );
  }

  function sharedOf(
    { manner }: IAutoMovieMotionHumanTemplateParams,
  ): IAutoMovieMotionHumanTemplateParams {
    return manner === undefined ? {} : { manner };
  }
}
