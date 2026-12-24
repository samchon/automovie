import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanDriveKey,
  IAutoMovieMotionHumanEffectorHand,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanReachGoalStage,
  IAutoMovieMotionHumanTemplateParams,
} from "@automovie/interface";

import type { IWorkBeat } from "../../internal/work/IWorkBeat";
import { drivenBeat } from "../../internal/work/drivenBeat";
import { handledBeat } from "../../internal/work/handledBeat";
import { pressedBeat } from "../../internal/work/pressedBeat";
import { workPlay } from "../../internal/work/workPlay";
import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanMechanism as Mechanism } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanMechanism";
import { AutoMovieMotionHumanLook as Look } from "../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanHand as Hand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase as Base } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanTrunk as Trunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach as Reach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../primitives/human/body/AutoMovieMotionHumanSide";

type Operand = IAutoMovieMotionHumanOperand<string>;
type Goal = IAutoMovieMotionHumanReachGoalStage<string>;

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

const { other } = AutoMovieMotionHumanSide;

/**
 * What somebody seated in a vehicle does with its controls and belts.
 *
 * The acts on a car name its joints and sites as `AutoMovieArchetypeCar` with a cockpit
 * does.
 */
export namespace AutoMovieMotionHumanVehicleCabin {
  /** The seated entry and the action's fixed cues. */
  export interface ICabin {
    /** The moving seat and the rider's optional response to its movement. */
    seat: Pick<IAutoMovieMotionHumanBase.IRide, "site" | "share" | "attitude">;

    /** The left and right foot surfaces, read on the moving cabin. */
    feet: IAutoMovieMotionHumanBase.IFeet;

    /** The hand that stays with the primary control while the other works the lever. */
    primaryHand: AutoMovieHumanSide;

    /**
     * Positive seconds to take the primary control.
     *
     * @exclusiveMinimum 0
     */
    approach: number;

    /**
     * Positive seconds to scan the target and reach the lever.
     *
     * @exclusiveMinimum 0
     */
    scan: number;

    /**
     * Positive seconds from contact with the lever to completion of its stroke.
     *
     * @exclusiveMinimum 0
     */
    stroke: number;

    /**
     * Positive seconds for the operating hand to return to its entry position.
     *
     * @exclusiveMinimum 0
     */
    recover: number;
  }

  /** A grip that rides an independently articulated cabin lever. */
  export interface ILever {
    /** The grip site on the hinged lever. */
    target: IAutoMovieMotionFrameTargetSite;

    /** The signed change in lever angle, degrees in the hinge's coordinates. */
    angle: number;
  }

  /** A driver checking a mirror and shifting a hinged selector. */
  export interface IDrive extends ICabin {
    /** A rim grip carried by the authored steering wheel motion. */
    wheel: IAutoMovieMotionFrameTargetSite;

    /** The mirror the driver checks before shifting. */
    mirror: IAutoMovieMotionFrameTarget;

    /** The selector grip and its change of gear. */
    selector: ILever;
  }

  /** A pilot scanning an instrument and working a hinged throttle. */
  export interface IPilot extends ICabin {
    /** A grip carried by the authored yoke or stick motion. */
    yoke: IAutoMovieMotionFrameTargetSite;

    /** The instrument the pilot checks before moving the throttle. */
    instrument: IAutoMovieMotionFrameTarget;

    /** The throttle grip and its commanded travel. */
    throttle: ILever;
  }

  /**
   * Follow a moving steering rim with one hand while checking a mirror and shifting.
   *
   * Enter seated with both feet on their named surfaces and hands free. The
   * steering grip closes at `mirrorCheck` and remains through `shiftGear` and
   * `recover`. The other hand reaches during the mirror check, drives the
   * selector through the shift and returns to its entry position.
   *
   * The vehicle supplies its seat, pedals and steering motion, as Godot's
   * VehicleBody3D supplies steering independently of the rider (MIT,
   * 8bcb7986fa6b08727bac7d1db32920af445bf508, scene/3d/physics/vehicle_body_3d.cpp).
   * The selector's drive is published on the action clock.
   *
   * @mechanics delegated
   */
  export function drive(p: IDrive): IAutoMovieMotionHumanPlay {
    return operate(
      "drive",
      p,
      p.wheel,
      p.mirror,
      p.selector,
      "mirrorCheck",
      "shiftGear",
    );
  }

  /** Hold the yoke through the instrument scan, throttle stroke and hand return. */
  export function pilot(p: IPilot): IAutoMovieMotionHumanPlay {
    return operate(
      "pilot",
      p,
      p.yoke,
      p.instrument,
      p.throttle,
      "instrumentScan",
      "adjustThrottle",
    );
  }

  /** Somebody who sits in a car through an act. */
  export interface ISitting extends IAutoMovieMotionHumanTemplateParams {
    /** The car. */
    readonly car: string;

    /** The seat and how the trunk answers its movement. */
    readonly seat: ICabin["seat"];

    /** What each sole rests on, unless the act moves that foot. */
    readonly feet: IAutoMovieMotionHumanBase.IFeet;
  }

  /** The belts of a car, each named after its seat. */
  export type Belt = "driver" | "passenger" | "rearLeft" | "rearRight";

  /** Fasten or unfasten a belt. */
  export interface ISeatbelt extends ISitting {
    readonly action: "fasten" | "unfasten";

    readonly belt: Belt;

    /**
     * The tongue, a prop of its own such as `AutoMovieArchetypeSeatbeltTongue`: at its rest
     * below the guide when the belt is fastened and in the buckle when it is unfastened.
     */
    readonly tongue: string;

    /** The hand that carries the tongue. The thumb of the other one presses the release. */
    readonly hand: AutoMovieHumanSide;

    /**
     * Metres the tongue passes ahead of the breastbone.
     *
     * @exclusiveMinimum 0
     */
    readonly ahead: number;

    /**
     * Metres above the buckle from where the tongue goes straight in or to where it comes
     * straight out.
     *
     * @exclusiveMinimum 0
     */
    readonly clear: number;

    /** Degrees the trunk turns to the guide of the belt, positive to the left. */
    readonly turnDegrees: number;

    /**
     * Metres the release goes down.
     *
     * @exclusiveMinimum 0
     */
    readonly press: number;

    readonly seconds: IBeltSeconds;
  }

  export interface IBeltSeconds {
    /** Seconds the hands take to the tongue and to the release. @exclusiveMinimum 0 */
    readonly reach: number;

    /** Seconds between the guide and the breastbone. @exclusiveMinimum 0 */
    readonly draw: number;

    /** Seconds between the breastbone and the place over the buckle. @exclusiveMinimum 0 */
    readonly lower: number;

    /** Seconds into the buckle or out of it. @exclusiveMinimum 0 */
    readonly latch: number;

    /** Seconds the hand takes back. @exclusiveMinimum 0 */
    readonly withdraw: number;
  }

  /**
   * Draw the tongue of a seat belt across the chest into its buckle, or let it out and lead
   * it back to its rest.
   *
   * The webbing is a movement line of the scene through the car's
   * `<belt>SeatbeltAnchor`, the shoulder, the breastbone, the `slot` of the tongue, the hip
   * and the car's `<belt>SeatbeltLowerAnchor`; this act moves the tongue it runs through.
   *
   * @param props The belt, the hand, the way of the tongue and the seconds, such as
   *   {@link BELT}.
   * @returns The play. Fastening publishes `tongueTaken`, `crossed`, `aligned` and
   *   `tonguePlaced` in the buckle; unfastening publishes `pressed` with the tongue in hand,
   *   `freed` over the buckle, `crossed` and `stowed`.
   */
  export function seatbeltFastenUnfasten(
    props: ISeatbelt,
  ): IAutoMovieMotionHumanPlay {
    return props.action === "fasten" ? fastened(props) : unfastened(props);
  }

  function operate(
    name: string,
    p: ICabin,
    control: IAutoMovieMotionFrameTargetSite,
    checked: IAutoMovieMotionFrameTarget,
    lever: ILever,
    scan: string,
    stroke: string,
  ): IAutoMovieMotionHumanPlay {
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", name: "seat", operation: "ride" },
        parts: [{ type: "inputs", name: "controls", over: ["base"] }],
        policy: { decisive: stroke },
      },
      binding: {
        timing: {
          phases: [
            { name: "approach", length: p.approach, fixed: true },
            { name: scan, length: p.scan, fixed: true },
            { name: stroke, length: p.stroke, fixed: true },
            { name: "recover", length: p.recover, fixed: true },
          ],
        },
        operands: {
          seat: Base.ride({ ...p.seat, posture: "seat", feet: p.feet }),
        },
        groups: {
          controls: [
            AutoMovieMotionHumanGrip.on({
              target: control,
              side: p.primaryHand,
              time: scan,
              take: false,
            }),
            Look.at({
              target: checked,
              start: scan,
              end: stroke,
              recruit: "head",
            }),
            AutoMovieMotionHumanGrip.drive({
              target: lever.target,
              effector: {
                type: "hand",
                side: p.primaryHand === "left" ? "right" : "left",
                surface: "grip",
              },
              mechanism: { type: "swing", angle: lever.angle, toward: "hinge" },
              start: scan,
              time: stroke,
              holdEnd: "recover",
              release: "recover",
              end: "end",
            }),
          ],
        },
      },
    };
  }

  function fastened(props: ISeatbelt): IAutoMovieMotionHumanPlay {
    const { car, belt, tongue, hand, seconds } = props;
    const buckle: string = `${belt}SeatbeltBuckle`;
    return workPlay({
      ...sharedOf(props),
      name: "seatbeltFasten",
      base: seated(props),
      decisive: "tonguePlaced",
      beats: [
        handledBeat(
          {
            name: "tongue",
            prop: tongue,
            hand,
            start: { type: "taken", grip: "grip", reach: seconds.reach },
            stops: [
              {
                name: "crossed",
                seconds: seconds.draw,
                move: { type: "at", site: "tip", target: overChest(props) },
              },
              {
                name: "aligned",
                seconds: seconds.lower,
                move: { type: "at", site: "tip", target: overBuckle(props) },
              },
            ],
            place: {
              target: { type: "mount", entity: car, site: buckle },
              via: "tip",
              seconds: seconds.latch,
              withdraw: seconds.withdraw,
            },
          },
          "start",
          "end",
        ),
        {
          phases: [],
          operations: [
            turned({
              degrees: props.turnDegrees,
              start: "start",
              reached: "tongueTaken",
              leave: "tongueTaken",
              end: "crossed",
            }),
            Look.at<string>({
              target: on(tongue, "grip"),
              start: "start",
              end: "tongueTaken",
              recruit: "head",
            }),
            Look.at<string>({
              target: on(car, buckle),
              start: "crossed",
              end: "tonguePlaced",
              recruit: "head",
            }),
          ],
        },
      ],
    });
  }

  function unfastened(props: ISeatbelt): IAutoMovieMotionHumanPlay {
    const { car, belt, tongue, hand, press, seconds } = props;
    const release: string = `${belt}SeatbeltRelease`;
    const at = (instant: string, target: IAutoMovieMotionFrameTarget): Goal => ({
      type: "goal",
      start: instant,
      end: instant,
      goal: {
        effector: { type: "held", prop: tongue, site: "tip" },
        target,
        align: "frame",
      },
    });
    return workPlay({
      ...sharedOf(props),
      name: "seatbeltUnfasten",
      base: seated(props),
      decisive: "freed",
      beats: [
        {
          phases: [
            { name: "start", length: seconds.reach },
            { name: "pressed", length: seconds.latch },
            { name: "freed", length: seconds.lower },
            { name: "crossed", length: seconds.draw },
            { name: "stowed", length: seconds.withdraw },
          ],
          operations: [
            Hand.pressSites<string>({
              side: other(hand),
              start: "start",
              end: "crossed",
              contacts: [
                {
                  digit: "thumbPad",
                  target: on(car, release),
                  travel: press,
                  drive: release,
                  time: "pressed",
                  hold: "freed",
                },
              ],
            }),
            AutoMovieMotionHumanGrip.on<string>({
              target: on(tongue, "grip"),
              side: hand,
              start: "start",
              time: "pressed",
              stages: [
                at("freed", overBuckle(props)),
                at("crossed", overChest(props)),
              ],
              release: "stowed",
              back: "end",
              place: {
                target: {
                  type: "mount",
                  entity: car,
                  site: `${belt}SeatbeltTongue`,
                },
                via: "slot",
              },
            }),
            Look.at<string>({
              target: on(car, release),
              start: "start",
              end: "freed",
              recruit: "head",
            }),
            turned({
              degrees: props.turnDegrees,
              start: "freed",
              reached: "stowed",
              leave: "stowed",
              end: "end",
            }),
          ],
        },
      ],
    });
  }

  /** Before the breastbone, the tongue in the attitude of the buckle that takes it. */
  function overChest(
    { car, belt, ahead }: ISeatbelt,
  ): IAutoMovieMotionFrameTarget {
    const from = { type: "site", site: "sternum" } as const;
    return {
      type: "proportional",
      of: on(car, `${belt}SeatbeltBuckle`),
      axes: "of",
      x: { from },
      y: { from },
      z: { from, metres: ahead },
    };
  }

  /** On the axis of the buckle, above its mouth. */
  function overBuckle(
    { car, belt, clear }: ISeatbelt,
  ): IAutoMovieMotionFrameTarget {
    return {
      type: "proportional",
      of: on(car, `${belt}SeatbeltBuckle`),
      axes: "of",
      y: { metres: clear },
    };
  }

  /** The belt of a driver on the left of the car. The numbers are authored choices. */
  export const BELT = {
    hand: "right",
    ahead: 0.09,
    clear: 0.05,
    turnDegrees: 18,
    press: 0.002,
    seconds: { reach: 0.8, draw: 0.6, lower: 0.5, latch: 0.25, withdraw: 0.5 },
  } as const satisfies Pick<ISeatbelt, "hand" | "ahead" | "clear" | "turnDegrees" | "press" | "seconds">;

  /** One control of a cockpit and how it is worked. */
  export type IControl = IIgnitionKey | IPushStart | IHonk | IStalk | IParkingBrake;

  export interface IOperated extends ISitting {
    /** The hand that works the control. */
    readonly hand: AutoMovieHumanSide;

    /**
     * The rim site that the other hand holds meanwhile, such as `leftSteeringGrip`; that
     * hand is left as it was when absent.
     */
    readonly wheel?: string;
  }

  /** The brake is held down while the engine starts. */
  export interface IStarting extends IOperated {
    /**
     * Metres the brake pedal is down.
     *
     * @exclusiveMinimum 0
     */
    readonly brake: number;

    /** Seconds the right foot takes to or from the pedal, and the pedal takes down or up. */
    readonly foot: { readonly step: number; readonly press: number };
  }

  /** Turn the key in its lock until the engine runs. */
  export interface IIgnitionKey extends IStarting {
    readonly control: "ignitionKey";

    /**
     * Degrees clockwise, as the driver sees it, from where the key stands to the starter.
     *
     * @exclusiveMinimum 0
     */
    readonly start: number;

    /**
     * Degrees clockwise from where the key stood to where it springs back to.
     *
     * @minimum 0
     */
    readonly run: number;

    /** Seconds to the key, of its turn, at the starter, back to `run`, on the key and back. */
    readonly seconds: {
      readonly reach: number; readonly turn: number; readonly crank: number;
      readonly spring: number; readonly settle: number; readonly withdraw: number;
    };
  }

  /** Press the start button with the index finger. */
  export interface IPushStart extends IStarting {
    readonly control: "pushStart";

    /**
     * Metres the button goes in.
     *
     * @exclusiveMinimum 0
     */
    readonly press: number;

    /** Seconds to the button, on it and back. */
    readonly seconds: { readonly reach: number; readonly hold: number; readonly withdraw: number };
  }

  /** Press the horn in the middle of the wheel. */
  export interface IHonk extends IOperated {
    readonly control: "honkHorn";

    /** The part of the hand on the pad, such as the palm or the thumb. */
    readonly surface: IAutoMovieMotionHumanEffectorHand["surface"];

    /**
     * Metres the pad goes in.
     *
     * @exclusiveMinimum 0
     */
    readonly press: number;

    /** Seconds to the pad, of the pad in or out, while it sounds, and back. */
    readonly seconds: { readonly reach: number; readonly press: number; readonly hold: number; readonly withdraw: number };
  }

  /** Flick the turn signal. The hand leaves the rim for it. */
  export interface IStalk extends IOperated {
    readonly control: "turnStalkUp" | "turnStalkDown";

    /**
     * Degrees the stalk moves.
     *
     * @exclusiveMinimum 0
     */
    readonly degrees: number;

    readonly seconds: ILeverSeconds;
  }

  /** Raise the lever of the parking brake or let it down. */
  export type IParkingBrake = IOperated & { readonly seconds: ILeverSeconds } & (
    | {
      readonly control: "parkingBrakeEngage";

      /**
       * Degrees the lever is raised by.
       *
       * @exclusiveMinimum 0
       */
      readonly degrees: number;
    }
    | {
      /** The lever goes down to its own zero. */
      readonly control: "parkingBrakeRelease";
    }
  );

  /** Seconds to a lever, of its stroke, on it and back. */
  export interface ILeverSeconds {
    readonly reach: number;
    readonly stroke: number;
    readonly settle: number;
    readonly withdraw: number;
  }

  /**
   * Work one control of a car: start its engine, sound the horn, signal a turn or set the
   * parking brake.
   *
   * @param props The control, the hand and the times, with travels such as {@link CONTROLS}.
   * @returns The play. In a start the right foot is on the brake from `footed` to `lifted`,
   *   and the pedal is down from `braked` to `started`. A key is held from `keyHeld` to
   *   `keyLeft`, at the starter at `cranked` and running at `running`; a button is down from
   *   `button1` to `button1Up`; the horn sounds from `honked` to `honkedEnd`; a stalk is over
   *   at `signalled` and a parking brake at `set`.
   */
  export function ignitionAndControls(
    props: IControl,
  ): IAutoMovieMotionHumanPlay {
    switch (props.control) {
      case "ignitionKey": {
        const { car, hand, start, run, seconds } = props;
        return started(props, "running", drivenBeat({
          name: "key", prop: car, articulation: "ignition", handle: "ignition", hand, reach: seconds.reach,
          // The joint counts its turn counterclockwise.
          travels: [
            { name: "cranked", travel: -start, seconds: seconds.turn, hold: seconds.crank },
            { name: "running", travel: -run, seconds: seconds.spring },
          ],
          settle: seconds.settle, withdraw: seconds.withdraw,
        }, "braked", "started"));
      }
      case "pushStart": {
        const { car, hand, press, seconds } = props;
        return started(
          props,
          "button1",
          pressedBeat(
            {
              name: "button",
              prop: car,
              hand,
              digit: "indexTip",
              keys: ["startButton"],
              travel: press,
              reach: seconds.reach,
              dwell: seconds.hold,
              gap: seconds.withdraw,
              withdraw: seconds.withdraw,
            },
            "braked",
            "started",
          ),
        );
      }
      case "honkHorn":
        return honked(props);
      case "turnStalkUp":
        return thrown(props, {
          ...STALK,
          travel: -props.degrees,
        });
      case "turnStalkDown":
        return thrown(props, {
          ...STALK,
          travel: props.degrees,
        });
      case "parkingBrakeEngage":
        return thrown(props, {
          ...PARKING,
          travel: props.degrees,
        });
      case "parkingBrakeRelease":
        return thrown(props, {
          ...PARKING,
          travel: "rest",
        });
    }
  }

  /** The joint counts the tip of the stalk downward. */
  const STALK = {
    name: "stalk",
    articulation: "turnSignalStalk",
    handle: "turnSignalGrip",
    done: "signalled",
  } as const;

  const PARKING = {
    name: "lever",
    articulation: "parkingBrake",
    handle: "parkingBrakeGrip",
    done: "set",
  } as const;

  /** The foot is on the brake before the hand leaves, and until it is back. */
  function started(
    props: IIgnitionKey | IPushStart,
    decisive: string,
    hand: IWorkBeat,
  ): IAutoMovieMotionHumanPlay {
    const { car, brake, foot } = props;
    return workPlay({
      ...sharedOf(props),
      name: props.control,
      base: seated(props),
      decisive,
      beats: [
        {
          phases: [
            { name: "start", length: foot.step },
            { name: "footed", length: foot.press },
          ],
          operations: [],
        },
        hand,
        {
          phases: [
            { name: "started", length: foot.press },
            { name: "lifted", length: foot.step },
          ],
          operations: [
            legged(car, "right", [
              { pedal: "brakePedal", time: "footed", until: "lifted" },
            ]),
            Mechanism.drive<string>({
              prop: car,
              articulation: "brakePedal",
              keys: [
                { time: "footed", travel: 0 },
                { time: "braked", travel: brake, stop: true },
                { time: "started", travel: brake, stop: true },
                { time: "lifted", travel: 0 },
              ],
            }),
            ...steadied(props, "footed"),
          ],
        },
      ],
    });
  }

  function honked(props: IHonk): IAutoMovieMotionHumanPlay {
    const { car, hand, surface, press, seconds } = props;
    return workPlay({
      ...sharedOf(props),
      name: props.control,
      base: seated(props),
      decisive: "honked",
      beats: [
        {
          phases: [
            { name: "start", length: seconds.reach },
            { name: "touched", length: seconds.press },
            { name: "honked", length: seconds.hold },
            { name: "honkedEnd", length: seconds.press },
            { name: "released", length: seconds.withdraw },
          ],
          operations: [
            Reach.arm<string>({
              side: hand,
              back: "end",
              stages: [
                {
                  type: "goal",
                  start: "touched",
                  end: "released",
                  touch: true,
                  goal: {
                    effector: { type: "hand", side: hand, surface },
                    target: on(car, "hornPad"),
                    align: "contact",
                    track: "live",
                  },
                },
              ],
            }),
            Mechanism.drive<string>({
              prop: car,
              articulation: "hornPad",
              keys: [
                { time: "touched", travel: 0 },
                { time: "honked", travel: press, stop: true },
                { time: "honkedEnd", travel: press, stop: true },
                { time: "released", travel: 0 },
              ],
            }),
            ...steadied(props, "touched"),
          ],
        },
      ],
    });
  }

  interface IThrow {
    readonly name: string;
    readonly articulation: string;
    readonly handle: string;

    /** The instant the joint is there. */
    readonly done: string;

    readonly travel: number | "rest";
  }

  function thrown(
    props: IStalk | IParkingBrake,
    lever: IThrow,
  ): IAutoMovieMotionHumanPlay {
    const { car, hand, seconds } = props;
    const { name, articulation, handle, done, travel } = lever;
    return workPlay({
      ...sharedOf(props),
      name: props.control,
      base: seated(props),
      decisive: done,
      beats: [
        drivenBeat(
          {
            name,
            prop: car,
            articulation,
            handle,
            hand,
            reach: seconds.reach,
            travels: [{ name: done, travel, seconds: seconds.stroke }],
            settle: seconds.settle,
            withdraw: seconds.withdraw,
          },
          "start",
          "end",
        ),
        { phases: [], operations: steadied(props, `${name}Held`) },
      ],
    });
  }

  /** The other hand on the rim, there by an instant and kept. */
  function steadied(
    { car, hand, wheel }: IOperated,
    time: string,
  ): readonly Operand[] {
    return wheel === undefined
      ? []
      : [
          AutoMovieMotionHumanGrip.on<string>({
            target: on(car, wheel),
            side: other(hand),
            time,
            take: false,
          }),
        ];
  }

  /**
   * Travels and times for the controls of `AutoMovieArchetypeCar`, whose key stands turned
   * counterclockwise by at least `start` before the act. The numbers are authored choices.
   */
  export const CONTROLS = {
    ignitionKey: {
      control: "ignitionKey",
      start: 75,
      run: 50,
      brake: 0.03,
      foot: { step: 0.4, press: 0.25 },
      seconds: {
        reach: 0.6,
        turn: 0.35,
        crank: 0.7,
        spring: 0.15,
        settle: 0.1,
        withdraw: 0.5,
      },
    },
    pushStart: {
      control: "pushStart",
      press: 0.003,
      brake: 0.03,
      foot: { step: 0.4, press: 0.25 },
      seconds: { reach: 0.6, hold: 0.35, withdraw: 0.5 },
    },
    honkTap: {
      control: "honkHorn",
      surface: "thumbPad",
      press: 0.004,
      seconds: { reach: 0.3, press: 0.08, hold: 0.12, withdraw: 0.35 },
    },
    honkLong: {
      control: "honkHorn",
      surface: "palm",
      press: 0.004,
      seconds: { reach: 0.3, press: 0.08, hold: 1.6, withdraw: 0.5 },
    },
    signalUp: {
      control: "turnStalkUp",
      degrees: 8,
      seconds: { reach: 0.4, stroke: 0.2, settle: 0.1, withdraw: 0.4 },
    },
    signalDown: {
      control: "turnStalkDown",
      degrees: 8,
      seconds: { reach: 0.4, stroke: 0.2, settle: 0.1, withdraw: 0.4 },
    },
    brakeOn: {
      control: "parkingBrakeEngage",
      degrees: 25,
      seconds: { reach: 0.6, stroke: 0.5, settle: 0.15, withdraw: 0.5 },
    },
    brakeOff: {
      control: "parkingBrakeRelease",
      seconds: { reach: 0.6, stroke: 0.5, settle: 0.15, withdraw: 0.5 },
    },
  } as const satisfies Readonly<Record<string, Preset>>;

  /** A passage at the wheel with both hands, both feet and the eyes. */
  export interface ISteer extends ISitting {
    /**
     * The stretches of the passage in order. The first one is named `start`.
     *
     * @minItems 1
     */
    readonly stretches: readonly IStretch[];

    /** What each hand holds, in order. A hand without a row rests. */
    readonly hands: Readonly<Partial<Record<AutoMovieHumanSide, readonly IHold[]>>>;

    /** The pedals each foot is on, in order. A foot without a row stays on its rest. */
    readonly soles?: Readonly<Partial<Record<AutoMovieHumanSide, readonly ISole[]>>>;

    /** Metres each pedal is down, at instants in order. A pedal without a row stays up. */
    readonly pedals?: Readonly<Partial<Record<Pedal, readonly IAutoMovieMotionHumanDriveKey<string>[]>>>;

    /** What is looked at, in order: the road, a mirror or the lane behind the shoulder. */
    readonly looks?: readonly IGlance[];

    /** Turns of the trunk on the seat, in order. */
    readonly turns?: readonly ITwist[];

    /** The instant the passage is about; its end when absent. */
    readonly decisive?: string;
  }

  /** The pedals of a car. */
  export type Pedal = "accelerator" | "brakePedal" | "clutchPedal";

  /** A stretch over which the wheel turns on, back or not at all. */
  export interface IStretch {
    /** The instant it opens. */
    readonly name: string;

    /** @exclusiveMinimum 0 */
    readonly seconds: number;

    /**
     * Degrees of the wheel at the end of the stretch, from where it stood as the act was
     * entered, positive to the left.
     */
    readonly wheel: number;
  }

  /** One thing a hand holds over some stretches. */
  export interface IHold {
    readonly on: IRimSite | IRimPlace | IRest;

    /** The instant the hand leaves for it; the start of the act when absent. */
    readonly start?: string;

    /** The instant the hand is there. */
    readonly time: string;

    /** The instant the hand lets go; it stays to the end when absent. */
    readonly until?: string;
  }

  /** A grip of the car, such as `leftSteeringGrip`. */
  export interface IRimSite {
    readonly type: "grip";
    readonly site: string;
  }

  /**
   * A place of the rim between its grips. The car has no site there for the digits to close
   * on, so the hand lies on the rim with its fingers as they were.
   */
  export interface IRimPlace {
    readonly type: "rim";

    /**
     * Degrees along the rim from its top grip, positive toward the left grip, counted on the
     * wheel itself, which carries the place round.
     */
    readonly degrees: number;
  }

  /** A palm laid on something, such as the back of the seat beside. */
  export interface IRest {
    readonly type: "rest";
    readonly target: IAutoMovieMotionFrameTarget;
  }

  /** The ball of a foot on a pedal over some stretches. */
  export interface ISole {
    readonly pedal: Pedal;

    /** The instant the ball is on it. */
    readonly time: string;

    /** The instant it leaves. */
    readonly until: string;
  }

  /** A look over some stretches. */
  export interface IGlance {
    readonly target: IAutoMovieMotionFrameTarget;
    readonly start: string;
    readonly end: string;

    /** The segments that may turn to it. */
    readonly recruit: IAutoMovieMotionHumanGaze.Recruit;
  }

  /** A turn of the trunk that comes, stays and goes. */
  export interface ITwist {
    /** Degrees, positive to the left. */
    readonly degrees: number;
    readonly start: string;
    readonly reached: string;
    readonly leave: string;
    readonly end: string;
  }

  /**
   * Steer with both hands, work the pedals and look about, going forward or backing up.
   *
   * The act turns the wheel by the stated degrees, and each hand rides the place of the rim
   * it holds until it lets go for another one. The vehicle supplies its own way: the act
   * neither moves it nor reads its speed. The ball of a foot is on its pedal and moves with
   * it, and the heel is free.
   *
   * @param props The stretches with the wheel, and what hands, feet, eyes and trunk do on
   *   them, such as {@link HAND_OVER_HAND} or {@link REVERSING}.
   * @returns The play, which publishes the name of every stretch after the first.
   */
  export function steerAndDrive(props: ISteer): IAutoMovieMotionHumanPlay {
    const { car, stretches, hands, soles = {}, pedals = {}, looks = [], turns = [], decisive } = props;
    return workPlay({
      ...sharedOf(props), name: "steerAndDrive", base: seated(props), ...(decisive === undefined ? {} : { decisive }),
      beats: [{
        phases: stretches.map(({ name, seconds }) => ({ name, length: seconds })),
        operations: [
          Mechanism.drive<string>({
            prop: car, articulation: "wheel",
            keys: [
              { time: "start", travel: 0 },
              ...stretches.map(({ wheel }, i) => ({ time: stretches[i + 1]?.name ?? "end", travel: wheel })),
            ],
          }),
          ...SIDES.flatMap((side) => (hands[side] ?? []).map((hold) => holding(car, side, hold))),
          ...SIDES.flatMap((side) => soles[side] === undefined ? [] : [legged(car, side, soles[side])]),
          ...PEDALS.flatMap((pedal) => pedals[pedal] === undefined
            ? [] : [Mechanism.drive<string>({ prop: car, articulation: pedal, keys: pedals[pedal] })]),
          ...looks.map((look) => Look.at<string>(look)),
          ...turns.map(turned),
        ],
      }],
    });
  }

  type Preset<C extends IControl = IControl> = C extends IControl ? Omit<C, keyof IOperated> : never;

  const PEDALS: readonly Pedal[] = ["accelerator", "brakePedal", "clutchPedal"];

  function holding(
    car: string,
    side: AutoMovieHumanSide,
    { on: held, start = "start", time, until }: IHold,
  ): Operand {
    if (held.type === "grip") return AutoMovieMotionHumanGrip.on<string>({
      target: on(car, held.site), side, start, time, take: false, ...(until === undefined ? {} : { release: until }),
    });
    return Reach.arm<string>({
      side,
      start,
      stages: [
        {
          type: "goal",
          start: time,
          end: until ?? "end",
          touch: true,
          goal: held.type === "rest"
            ? {
                effector: { type: "hand", side, surface: "palm" },
                target: held.target,
                align: "contact",
                track: "live",
              }
            : {
                effector: { type: "hand", side, surface: "grip" },
                target: rimmed(car, held.degrees),
                align: "contact",
                track: "live",
                freedom: { type: "cylinder", axis: { x: 1, y: 0, z: 0 } },
              },
        },
      ],
    });
  }

  /** The top grip turned along the rim, about the line that leaves the hub toward the driver. */
  function rimmed(car: string, degrees: number): IAutoMovieMotionFrameTarget {
    const hub = on(car, "wheel");
    return {
      type: "turn",
      of: on(car, "topSteeringGrip"),
      from: hub,
      to: { type: "proportional", of: hub, axes: "of", y: { metres: 1 } },
      degrees,
    };
  }

  /** The ball of one foot on pedals in turn, and back at its rest at the end. */
  function legged(
    car: string,
    side: AutoMovieHumanSide,
    rows: readonly ISole[],
  ): Operand {
    return Reach.leg<string>({
      side,
      back: "end",
      stages: rows.map(
        ({ pedal, time, until }): Goal => ({
          type: "goal",
          start: time,
          end: until,
          goal: {
            effector: { type: "foot", side, point: "ball" },
            target: on(car, pedal),
            align: "contact",
            track: "live",
          },
        }),
      ),
    });
  }

  function turned({ degrees, start, reached, leave, end }: ITwist): Operand {
    return Trunk.turn<string>({
      start,
      end,
      rise: { start, end: reached },
      fall: { start: leave, end },
      by: { type: "yaw", degrees },
    });
  }

  /**
   * A turn to the left with the hands crossing: the right one pushes the rim up and over, the
   * left one lets go low, reaches over it and pulls, and the right one takes the rim again at
   * its own side. The numbers are authored choices.
   */
  export const HAND_OVER_HAND = {
    stretches: [
      { name: "start", seconds: 0.6, wheel: 0 },
      { name: "turnIn", seconds: 0.5, wheel: 50 },
      { name: "cross", seconds: 0.5, wheel: 120 },
      { name: "pull", seconds: 0.8, wheel: 240 },
      { name: "round", seconds: 0.6, wheel: 240 },
    ],
    hands: {
      left: [
        {
          on: { type: "grip", site: "leftSteeringGrip" },
          time: "turnIn",
          until: "cross",
        },
        { on: { type: "rim", degrees: -180 }, start: "cross", time: "pull" },
      ],
      right: [
        {
          on: { type: "grip", site: "rightSteeringGrip" },
          time: "turnIn",
          until: "pull",
        },
        { on: { type: "rim", degrees: -330 }, start: "pull", time: "round" },
      ],
    },
    decisive: "pull",
  } as const satisfies Pick<ISteer, "stretches" | "hands" | "decisive">;

  /**
   * Backing up from a seat on the left: the left hand on top of the wheel and the trunk
   * turned to the right. Lay the right palm on the `passengerSeatBackTop` of the car and look
   * behind it from `start` to `facing`. The numbers are authored choices.
   */
  export const REVERSING = {
    stretches: [
      { name: "start", seconds: 1, wheel: 0 },
      { name: "backing", seconds: 1.6, wheel: 25 },
      { name: "straighten", seconds: 1.4, wheel: 0 },
      { name: "facing", seconds: 1, wheel: 0 },
    ],
    hands: {
      left: [{ on: { type: "grip", site: "topSteeringGrip" }, time: "backing" }],
    },
    turns: [
      {
        degrees: -45,
        start: "start",
        reached: "backing",
        leave: "facing",
        end: "end",
      },
    ],
    decisive: "backing",
  } as const satisfies Pick<ISteer, "stretches" | "hands" | "turns" | "decisive">;

  /** The body goes with the seat, and each sole with what it rests on. */
  function seated({ seat, feet }: ISitting): Operand {
    return Base.ride<string>({ ...seat, posture: "seat", feet });
  }

  function on(entity: string, site: string): IAutoMovieMotionFrameTargetSite {
    return { type: "site", entity, site };
  }

  function sharedOf(
    { manner }: IAutoMovieMotionHumanTemplateParams,
  ): IAutoMovieMotionHumanTemplateParams {
    return manner === undefined ? {} : { manner };
  }
}
