import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanDriveKey,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMovieMotionHumanTravelCar,
} from "@automovie/interface";

import { workPlay } from "../../internal/work/workPlay";
import { AutoMovieMotionHumanClearance } from "../../primitives/human/authoring/contact/AutoMovieMotionHumanClearance";
import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanMechanism } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanMechanism";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanSide } from "../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanObject } from "../../primitives/human/perform/AutoMovieMotionHumanObject";

type Phase = IAutoMovieMotionHumanPhases.IPhase<string>;
type Operand = IAutoMovieMotionHumanOperand<string>;
type Contact = IAutoMovieMotionHumanBase.ISupportContact<string>;
type Key = IAutoMovieMotionHumanBase.ISupportKey<string>;
type Posture = Key["posture"];

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** Get into a car through its open door, and out of it again. */
export namespace AutoMovieMotionHumanCar {
  /** The seat, entry contacts, door opening and required head clearance in metres. */
  export interface IEntry extends AutoMovieMotionHumanBase.ICarEntry {
    through: IAutoMovieMotionHumanTravelCar.IParams["through"];
    gap: number;
  }

  /** Seat the pelvis before the trailing foot enters. Keep the crown clear throughout. */
  export function getIn(
    props: IEntry,
  ): IAutoMovieMotionHumanPlay {
    const { operation, clock } = AutoMovieMotionHumanBase.carEntry(props);
    return {
      name: "getIn",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", operation: "sided", name: "entry" },
        parts: [
          {
            type: "input",
            operation: "keepClear",
            name: "door",
            over: ["base"],
          },
        ],
        policy: { decisive: "seated" },
      },
      binding: {
        timing: clock,
        operands: {
          entry: operation,
          door: AutoMovieMotionHumanClearance.keep({
            regions: ["crown"],
            obstacle: props.through,
            gap: props.gap,
            start: "leadIn",
            end: "swung",
          }),
        },
      },
    };
  }

  /** Leave a parked car by the door beside the seat. */
  export interface IExit extends IAutoMovieMotionHumanTemplateParams {
    /** The car, with its sites named as `AutoMovieArchetypeCar` with a cockpit names them. */
    readonly car: string;

    /** The door, named after its seat: its latch, its hinge and its opening. */
    readonly door: "driver" | "passenger" | "rearLeft" | "rearRight";

    /** The side of the sitter that the door is on. The foot of that side goes out first. */
    readonly side: AutoMovieHumanSide;

    readonly leaf: ILeaf;

    /** Where each sole stands outside, +Y up and +Z where the performer faces there. */
    readonly stance: Readonly<Record<AutoMovieHumanSide, IAutoMovieMotionFrameTarget>>;

    /** Metres a sole is lifted on its way over the sill, and beside the car. */
    readonly lift: number;

    /** What each palm presses on while the hips come off the seat; a hand left out hangs. */
    readonly brace?: Readonly<Partial<Record<AutoMovieHumanSide, IAutoMovieMotionFrameTarget>>>;

    /**
     * Metres the crown keeps from the edge of the door opening.
     *
     * @minimum 0
     */
    readonly gap: number;

    readonly posture: IExitPosture;
    readonly seconds: IExitSeconds;

    /** The door is shut from outside; it is left open when absent. */
    readonly close?: IShutting;
  }

  /** The latch and the leaf of the door, from shut to open. */
  export interface ILeaf {
    /**
     * Metres the latch is pulled.
     *
     * @exclusiveMinimum 0
     */
    readonly pull: number;

    /** Degrees the leaf is open where the hand lets it go. @exclusiveMinimum 0 */
    readonly pushed: number;

    /** Degrees it swings open to by itself. @exclusiveMinimum 0 */
    readonly open: number;
  }

  /** The postures of leaving by a door on the left; a door on the right takes their reflection. */
  export interface IExitPosture {
    /** Seated and turned to the opening, both soles outside. */
    readonly turned: Posture;

    /** The trunk low over the knees with the hips still on the seat. */
    readonly forward: Posture;

    /** Off the seat and out under the roof, still bent. */
    readonly stooped: Posture;

    /** Upright beside the car. */
    readonly standing: Posture;
  }

  export interface IExitSeconds {
    /** Seconds the hand takes to the latch. @exclusiveMinimum 0 */
    readonly reach: number;

    /** Seconds of the pull. @exclusiveMinimum 0 */
    readonly pull: number;

    /** Seconds the hand pushes the leaf. @exclusiveMinimum 0 */
    readonly push: number;

    /** Seconds the leaf swings on. @exclusiveMinimum 0 */
    readonly swing: number;

    /** Seconds each foot takes over the sill. @exclusiveMinimum 0 */
    readonly step: number;

    /** Seconds the trunk takes forward and the hands to what they press on. @exclusiveMinimum 0 */
    readonly brace: number;

    /** Seconds the hands press before the hips come off. @exclusiveMinimum 0 */
    readonly press: number;

    /** Seconds from the seat out under the roof. @exclusiveMinimum 0 */
    readonly rise: number;

    /** Seconds to stand upright. @exclusiveMinimum 0 */
    readonly straighten: number;

    /** Seconds the performer stands at the end. @exclusiveMinimum 0 */
    readonly hold: number;
  }

  /** Two steps clear of the leaf, and the leaf swung shut by its outside handle. */
  export interface IShutting {
    /** Where each sole goes, +Z where the performer faces while the door is shut. */
    readonly stance: Readonly<Record<AutoMovieHumanSide, IAutoMovieMotionFrameTarget>>;

    readonly hand: AutoMovieHumanSide;

    /** Seconds of each step, to the handle, of the swing, on the handle and back. */
    readonly seconds: {
      readonly step: number; readonly reach: number; readonly swing: number; readonly settle: number; readonly withdraw: number;
    };
  }

  /**
   * Open the door from the seat, turn out of the car one leg after the other, stand up
   * under the roof and shut the door if asked.
   *
   * Enter seated with the door shut, the belt undone and the hand beside the door free. The
   * hips bear on the seat until both soles are down outside.
   *
   * @param props The door, the places of soles and hands, the postures and the seconds, such
   *   as {@link EXIT}.
   * @returns The play, which ends standing. It publishes `latchHeld`, `unlatched`, `pushed`,
   *   `opened`, `leadPlanted`, `planted`, `braced`, `lifted` as the hips leave the seat,
   *   `cleared` under the roof and `upright`; with a door to shut also `leadStepped`,
   *   `stepped`, `doorHeld`, `doorShut` and `doorLeft`.
   */
  export function getOut(props: IExit): IAutoMovieMotionHumanPlay {
    const { car, door, side: lead, leaf, stance, lift, brace = {}, gap, posture, seconds, close, manner } = props;
    const trail: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(lead);
    const latch: string = `${door}InteriorDoorLatch`;
    const mirrored: boolean = lead === "right";
    const outside: IAutoMovieMotionFrameTarget = stance[lead];
    const phases: Phase[] = [
      { name: "start", length: seconds.reach },
      { name: "latchHeld", length: seconds.pull },
      { name: "unlatched", length: seconds.push },
      { name: "pushed", length: seconds.swing },
      { name: "opened", length: seconds.step },
      { name: "leadPlanted", length: seconds.step },
      { name: "planted", length: seconds.brace },
      { name: "braced", length: seconds.press },
      { name: "lifted", length: seconds.rise },
      { name: "cleared", length: seconds.straighten },
    ];
    const swing: IAutoMovieMotionHumanDriveKey<string>[] = [
      { time: "unlatched", travel: 0 },
      { time: "pushed", travel: leaf.pushed },
      { time: "opened", travel: leaf.open, stop: true },
    ];
    const contacts: Contact[] = [
      { effector: { type: "pelvis" }, end: "lifted" },
      { effector: { type: "foot", side: lead }, end: "opened" },
      { effector: { type: "foot", side: trail }, end: "leadPlanted" },
      { effector: { type: "foot", side: lead }, target: stance[lead], start: "leadPlanted", lift, ...(close === undefined ? {} : { end: "upright" }) },
      { effector: { type: "foot", side: trail }, target: stance[trail], start: "planted", lift, ...(close === undefined ? {} : { end: "leadStepped" }) },
      ...SIDES.flatMap((hand): Contact[] => {
        const target = brace[hand];
        return target === undefined ? [] : [{ effector: { type: "hand", side: hand }, target, start: "braced", end: "cleared" }];
      }),
    ];
    const keys: Key[] = [
      { time: "start", posture: "entered", stop: true },
      { time: "opened", posture: "entered", stop: true },
      { time: "planted", posture: posture.turned, mirrored, facing: outside },
      {
        time: "braced",
        posture: posture.forward,
        mirrored,
        facing: outside,
        stop: true,
      },
      { time: "lifted", posture: posture.forward, mirrored, facing: outside },
      { time: "cleared", posture: posture.stooped, mirrored, facing: outside },
      {
        time: "upright",
        posture: posture.standing,
        mirrored,
        facing: outside,
        stop: true,
      },
    ];
    const work: Operand[] = [
      AutoMovieMotionHumanMechanism.drive<string>({
        prop: car,
        articulation: latch,
        keys: [
          { time: "latchHeld", travel: 0 },
          { time: "unlatched", travel: leaf.pull, stop: true },
          { time: "pushed", travel: leaf.pull, stop: true },
          { time: "opened", travel: "rest" },
        ],
      }),
      AutoMovieMotionHumanGrip.on<string>({
        target: on(car, latch),
        side: lead,
        start: "start",
        time: "latchHeld",
        release: "pushed",
        back: "opened",
        take: false,
      }),
      AutoMovieMotionHumanClearance.keep<string>({
        regions: ["crown"],
        obstacle: AutoMovieMotionHumanObject.aperture(car, `${door}Aperture`),
        gap,
        start: "opened",
        end: "upright",
      }),
    ];
    if (close === undefined)
      phases.push({ name: "upright", length: seconds.hold, still: true });
    else {
      const beside: IAutoMovieMotionFrameTarget = close.stance[lead];
      phases.push(
        { name: "upright", length: close.seconds.step },
        { name: "leadStepped", length: close.seconds.step },
        { name: "stepped", length: close.seconds.reach },
        { name: "doorHeld", length: close.seconds.swing },
        { name: "doorShut", length: close.seconds.settle },
        { name: "doorLeft", length: close.seconds.withdraw },
      );
      contacts.push(
        {
          effector: { type: "foot", side: lead },
          target: close.stance[lead],
          start: "leadStepped",
          lift,
        },
        {
          effector: { type: "foot", side: trail },
          target: close.stance[trail],
          start: "stepped",
          lift,
        },
      );
      keys.push(
        {
          time: "stepped",
          posture: posture.standing,
          mirrored,
          facing: beside,
          stop: true,
        },
        {
          time: "end",
          posture: posture.standing,
          mirrored,
          facing: beside,
          stop: true,
        },
      );
      swing.push(
        { time: "doorHeld", travel: leaf.open, stop: true },
        { time: "doorShut", travel: "rest", stop: true },
      );
      work.push(
        AutoMovieMotionHumanGrip.on<string>({
          target: on(car, `${door}DoorHandle`),
          side: close.hand,
          start: "stepped",
          time: "doorHeld",
          release: "doorLeft",
          back: "end",
          take: false,
        }),
      );
    }
    work.push(
      AutoMovieMotionHumanMechanism.drive<string>({
        prop: car,
        articulation: `${door}Door`,
        keys: swing,
      }),
    );
    return workPlay({
      name: "getOut",
      decisive: "upright",
      ...(manner === undefined ? {} : { manner }),
      base: AutoMovieMotionHumanBase.support<string>({
        contacts,
        keys,
        balance: "static",
        ends: "standing",
      }),
      beats: [{ phases, operations: work }],
    });
  }

  /**
   * One unhurried way out of a low car. The slants of the trunk and the bend of the knees
   * under the roof are authored choices. The hips and the ankles, and the knees on the seat,
   * are not stated: they follow from the seat, the places of the soles and the leaver's own
   * legs.
   *
   * @todo Waits for a support fit that takes an angle a posture leaves out from the contacts
   *   alone. Until then it starts from the angle the play was entered with, and an ankle can
   *   pay for a hip.
   */
  export const EXIT = {
    leaf: { pull: 0.02, pushed: 40, open: 60 },
    lift: 0.06,
    gap: 0.02,
    posture: {
      turned: {
        pitch: 5,
        joints: {
          leftUpperArm: [0, 5, 0],
          rightUpperArm: [0, 5, 0],
          leftLowerArm: { flexion: 12 },
          rightLowerArm: { flexion: 12 },
        },
      },
      forward: {
        pitch: 38,
        joints: { spine: [18, 0, 0], neck: { flexion: -5 } },
      },
      stooped: {
        pitch: 45,
        joints: {
          spine: [18, 0, 0],
          neck: { flexion: 0 },
          leftLowerLeg: { flexion: 55 },
          rightLowerLeg: { flexion: 55 },
        },
      },
      standing: { trunk: { pitch: 0 } },
    },
    seconds: {
      reach: 0.6,
      pull: 0.25,
      push: 0.5,
      swing: 0.4,
      step: 0.7,
      brace: 0.6,
      press: 0.25,
      rise: 0.7,
      straighten: 0.6,
      hold: 0.4,
    },
  } as const satisfies Pick<IExit, "leaf" | "lift" | "gap" | "posture" | "seconds">;

  function on(entity: string, site: string): IAutoMovieMotionFrameTargetSite {
    return { type: "site", entity, site };
  }
}
