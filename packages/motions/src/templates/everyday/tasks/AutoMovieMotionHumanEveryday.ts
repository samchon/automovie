import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBrace,
  IAutoMovieMotionHumanEffectorBack,
  IAutoMovieMotionHumanEffectorForearm,
  IAutoMovieMotionHumanHeadTilt,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartEntered,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanShiftStandingWeight,
  IAutoMovieMotionHumanStand,
  IAutoMovieMotionHumanSwipeTouchscreen,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieMotionHumanTypeText,
} from "@automovie/interface";

import { AutoMovieMotionHumanTrace } from "../../../primitives/human/authoring/contact/AutoMovieMotionHumanTrace";
import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanGesture } from "../../../primitives/human/authoring/gesture/AutoMovieMotionHumanGesture";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanBearing } from "../../../primitives/human/authoring/navigation/AutoMovieMotionHumanBearing";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRepeat } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanRepeat";

/** Daily actions with an explicit support and one clock for the whole action. */
export namespace AutoMovieMotionHumanEveryday {
  /** Hold the entered footing for the given seconds. Sway is measured in metres. */
  export function stand(
    props: IAutoMovieMotionHumanStand.IParams & { hold: number; settle?: number },
  ): IAutoMovieMotionHumanPlay {
    const { hold, settle, on, sway } = props;
    return {
      name: "stand",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", operation: "stand", name: "stance" },
        parts: [],
        policy: {
          yields: [
            "head",
            "leftHand",
            "rightHand",
            "leftArm",
            "rightArm",
            "trunkTurn",
          ],
          interrupts: {
            any: [
              { window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 },
            ],
          },
        },
      },
      binding: {
        timing: {
          phases: settle === undefined
            ? [{ name: "settled", length: hold, fixed: true }]
            : [
                { name: "settling", length: settle, fixed: true, event: false },
                { name: "settled", length: { type: "at", time: hold } },
              ],
        },
        operands: {
          stance: AutoMovieMotionHumanBase.stand({
            ...(on === undefined ? {} : { on: on.prop }),
            ...(sway === undefined ? {} : { sway }),
          }),
        },
      },
    };
  }

  /** Seat contact, settling and any leg crossing share the support clock. */
  export function sit(
    props: Parameters<typeof AutoMovieMotionHumanBase.prepareSeating>[0],
  ): IAutoMovieMotionHumanPlay {
    const { clock, operation } = AutoMovieMotionHumanBase.prepareSeating(props);
    return action("sit", clock, operation, [], { decisive: "seatContact" });
  }

  /** Descend onto the specified knees and keep or reverse the stance. */
  export function kneel(
    props: Parameters<typeof AutoMovieMotionHumanBase.prepareKneelTransition>[0],
  ): IAutoMovieMotionHumanPlay {
    const { clock, operation } = AutoMovieMotionHumanBase.prepareKneelTransition(
      props,
    );
    return action("kneel", clock, operation, [], {});
  }

  export interface ISeatedHold {
    /** Seconds to turn, hold the pose and return to entry. */
    rise: number;
    hold: number;
    fall: number;
    /** Chest yaw in degrees, positive to the left. */
    yaw?: number;
    /** Head roll in degrees, positive toward the left shoulder. */
    tilt?: number;
    /** Aim the head and eyes at the origin of this frame. */
    gaze?: IAutoMovieMotionFrameTarget;
  }

  /** Share one turn and return between the trunk, gaze and head tilt. */
  export function seatedHold(props: ISeatedHold): IAutoMovieMotionHumanPlay {
    const { rise, hold, fall, yaw, gaze, tilt } = props;
    const layers: IAutoMovieMotionHumanOperand[] = [];
    const window = { start: "start", end: "end", rise, fall };
    if (yaw !== undefined)
      layers.push(AutoMovieMotionHumanTrunk.turn({ ...window, by: { type: "yaw", degrees: yaw } }));
    if (gaze !== undefined)
      layers.push(AutoMovieMotionHumanLook.at({ ...window, target: gaze, recruit: "head" }));
    if (tilt !== undefined)
      layers.push(AutoMovieMotionHumanLook.tilt({ ...window, roll: tilt }));
    return action(
      "seatedHold",
      {
        phases: [
          { name: "turn", length: rise, fixed: true, event: false },
          {
            name: "settled",
            length: hold,
            fixed: true,
            event: gaze === undefined,
          },
          { name: "relax", length: fall, fixed: true },
        ],
      },
      AutoMovieMotionHumanBase.requireStationarySeatAndFeet(),
      layers,
      { decisive: "settled" },
    );
  }

  export interface ILeanOn {
    /** The back for a wall behind the performer or a forearm for a counter or rail. */
    effector:
      | IAutoMovieMotionHumanEffectorBack
      | IAutoMovieMotionHumanEffectorForearm;

    /** The support's contact point and outward normal, defined by the frame's +Y. */
    target: IAutoMovieMotionFrameTarget;

    /** Preferred tilt away from upright, degrees. The contacts may adjust it. */
    angle: number;

    /** Seconds to move from the standing entry onto the support. */
    approach: number;

    /** Seconds to bear on the target. */
    hold: number;

    /** Seconds to leave the support and return to standing. */
    recovery: number;
  }

  /** Bear on the named back or forearm contact and release it over planted feet. */
  export function leanOn(props: ILeanOn): IAutoMovieMotionHumanPlay {
    const { effector, angle, target, approach, hold, recovery } = props;
    const upright = { pitch: 0, roll: 0, yaw: 0, lift: 0, joints: {} };
    const lean = {
      ...upright,
      pitch: effector.type === "back" ? -angle : angle,
    };
    return action(
      "leanOn",
      {
        phases: [
          { name: "approach", length: approach, fixed: true, event: false },
          { name: "contact", length: hold, fixed: true, still: true },
          { name: "release", length: recovery, fixed: true },
        ],
      },
      AutoMovieMotionHumanBase.support({
        contacts: [
          { effector: { type: "foot", side: "left" } },
          { effector: { type: "foot", side: "right" } },
          { effector, target, start: "contact", end: "release" },
        ],
        keys: [
          { time: "start", posture: upright, stop: true },
          { time: "contact", posture: lean, stop: true },
          { time: "release", posture: lean, stop: true },
          { time: "end", posture: upright, stop: true },
        ],
        balance: "static",
        ends: "standing",
      }),
      [],
      {
        decisive: "contact",
        interrupts: {
          stand: [
            { window: { start: 1, end: 1 }, kind: "inertialize", entry: 0 },
          ],
        },
      },
    );
  }

  /** Set for a contact at a specified second of the hold. */
  export function brace(
    props: IAutoMovieMotionHumanBrace.IParams & { hold: number; prepare: number },
  ): IAutoMovieMotionHumanPlay {
    const { hold, prepare, kind, ...anticipation } = props;
    return action(
      "brace",
      {
        phases: [
          { name: "prepare", length: prepare, fixed: true, event: false },
          { name: "set", length: { type: "at", time: hold } },
        ],
      },
      AutoMovieMotionHumanBase.brace(
        {
          time: "set",
          ...(kind === undefined ? {} : { kind }),
        },
        anticipation,
      ),
      [],
      { decisive: "set" },
    );
  }

  export interface IPointAt {
    /** The free hand that points. */
    side: AutoMovieHumanSide;

    /** The target whose origin the index finger aims at. */
    target: IAutoMovieMotionFrameTarget;

    /**
     * Positive seconds from entry until the finger points at the target.
     * @exclusiveMinimum 0
     */
    approach: number;

    /**
     * Positive seconds from the point until the arm has returned to entry.
     * @exclusiveMinimum 0
     */
    recovery: number;
  }

  /** Reach toward the target and return to the entered pose. */
  export function pointAt(
    { side, target, approach, recovery }: IPointAt,
  ): IAutoMovieMotionHumanPlay {
    return action(
      "pointAt",
      {
        phases: [
          { name: "approach", length: approach, fixed: true, event: false },
          { name: "point", length: recovery, fixed: true, event: false },
        ],
      },
      AutoMovieMotionHumanBase.entered(),
      [
        AutoMovieMotionHumanReach.point({
          side,
          target,
          times: { point: "point", relax: "end" },
        }),
      ],
      { decisive: "point" },
    );
  }

  /** Place the gesture on the entry posture or on a yielding carrier. */
  export function gesture(
    props: AutoMovieMotionHumanGesture.Props,
  ): IAutoMovieMotionHumanPlay {
    const stroke = AutoMovieMotionHumanGesture.prepareStroke(props);
    return {
      name: "gesture",
      law: {
        type: "human",
        timing: { type: "input" },
        base: AutoMovieMotionHumanBase.entered(),
        parts: [{ type: "inputs", name: "stroke", over: ["base"] }],
        policy: { family: "gesture", decisive: "strokeStart" },
      },
      binding: { timing: stroke.clock, groups: { stroke: stroke.operations } },
    };
  }

  export interface ISwipeTouchscreen extends IAutoMovieMotionHumanSwipeTouchscreen {
    /** Seconds from the entered hand pose to the glass. */
    approach: number;

    /** Seconds to return to the entered hand pose after release. */
    withdraw: number;
  }

  /** Touch a named screen at the authored fractions, then withdraw. */
  export function swipeTouchscreen(
    props: ISwipeTouchscreen & { hand: AutoMovieHumanSide; duration: number },
  ): IAutoMovieMotionHumanPlay {
    const { prop, screen, from, to, hand, duration, approach, withdraw } = props;
    return action(
      "swipeTouchscreen",
      {
        phases: [
          { name: "approach", length: approach, fixed: true, event: false },
          { name: "touchIn", length: duration, fixed: true },
          { name: "touchOut", length: withdraw, fixed: true },
          { name: "withdrawn", length: 0 },
        ],
      },
      AutoMovieMotionHumanBase.entered(),
      [
        AutoMovieMotionHumanTrace.swipe({
          at: ["touchIn", "touchOut"],
          travel: ["approach", "withdrawn"],
          side: hand,
          screen: { type: "site", entity: prop, site: screen },
          from,
          to,
        }),
      ],
      { decisive: "touchIn" },
    );
  }

  /** Use the compiler's key passage for both the hands and the typing clock. */
  export function typeText(
    props: IAutoMovieMotionHumanTypeText.IParams,
  ): IAutoMovieMotionHumanPlay {
    const keys = AutoMovieMotionHumanHand.type({ ...props, start: "start" });
    return {
      name: "typeText",
      law: {
        type: "human",
        timing: { type: "input" },
        base: AutoMovieMotionHumanBase.entered(),
        parts: [
          { type: "input", operation: keys.type, name: "keys", over: ["base"] },
        ],
        policy: {},
      },
      binding: {
        operands: { keys },
        timing: {
          phases: [
            {
              name: "typing",
              fixed: true,
              event: false,
              length: {
                type: "operation",
                operation: { type: "input", name: "keys" },
              },
            },
          ],
          names: { end: "relax" },
        },
      },
    };
  }

  /** A head tilt that takes one duration in three equal parts, or each part's own seconds. */
  export type IHeadTilt = Omit<IAutoMovieMotionHumanHeadTilt, "duration"> & (
    | {
        /**
         * Seconds of the tilt, the hold and the return together, a third for each.
         *
         * @minimum 0.6
         */
        readonly duration: number;
        readonly pace?: never;
      }
    | {
        readonly duration?: never;

        /** Seconds of the tilt, the hold and the return. Those of the tilt and the return are longer than 0. */
        readonly pace: Readonly<Record<"rise" | "hold" | "fall", number>>;
      }
  );

  /** Tilt the head toward a shoulder, hold it there and return. */
  export function headTilt(props: IHeadTilt): IAutoMovieMotionHumanPlay {
    const length = (
      part: "rise" | "hold" | "fall",
    ): IAutoMovieMotionHumanPhases.Length =>
      props.pace === undefined
        ? { type: "part", of: props.duration, share: 1 / 3 }
        : props.pace[part];
    return action(
      "headTilt",
      {
        phases: [
          { name: "strokeStart", length: length("rise"), fixed: true },
          { name: "stroke", length: length("hold"), still: true },
          { name: "strokeEnd", length: length("fall"), fixed: true },
        ],
        names: { start: "ready", strokeEnd: "relax" },
        ...(props.manner === undefined ? {} : { manner: props.manner }),
      },
      AutoMovieMotionHumanBase.entered(),
      [
        AutoMovieMotionHumanLook.tilt({
          start: "start",
          end: "end",
          rise: { start: "start", end: "stroke" },
          fall: { start: "strokeEnd", end: "end" },
          roll: props.degrees,
          toward: "right",
        }),
      ],
      { decisive: "stroke" },
    );
  }

  /**
   * Degrees either side of the heading that both eyes see.
   *
   * @see Strasburger et al. (2011), J Vis 11(5):13
   */
  export const BINOCULAR_FIELD: number = 60;

  /** The visible field and which segments turn are authored with the target. */
  export type ILook = Omit<IAutoMovieMotionHumanLook.IAt<string>, "phases" | "start" | "end" | "rise" | "fall"> &
    { rise: number; hold: number; fall: number };

  /**
   * Turn to the target and return over the entered support.
   *
   * Nobody turns to what they have not noticed, so a target outside the field is
   * refused unless a `cue` calls to it. The field is {@link BINOCULAR_FIELD} when `field`
   * is absent and there is no `cue`; a wider one lets the performer turn to what they know
   * is there.
   */
  export function look(props: ILook): IAutoMovieMotionHumanPlay {
    return gaze(
      "look",
      props.cue === undefined ? { field: BINOCULAR_FIELD, ...props } : props,
    );
  }

  /** Include trunk rotation for a target behind the shoulder. */
  export function overShoulderGlance(
    props: Omit<ILook, "recruit">,
  ): IAutoMovieMotionHumanPlay {
    return gaze("overShoulderGlance", { ...props, recruit: "trunk" });
  }

  /** Shift laterally on both feet. Omit the return to end on the shifted side. */
  export function shiftStandingWeight(
    props: IAutoMovieMotionHumanShiftStandingWeight & { duration: number; hold: number },
  ): IAutoMovieMotionHumanPlay {
    const { by, duration, hold, returnDuration } = props;
    return action("shiftStandingWeight", {
      phases: [
        { name: "transfer", length: duration, fixed: true },
        { name: "shifted", length: hold, still: true },
        ...(returnDuration === undefined ? [] : [{ name: "release", length: returnDuration, fixed: true }]),
      ],
      ...(returnDuration === undefined ? {} : { names: { end: "returned" } }),
    }, AutoMovieMotionHumanBase.stand(), [AutoMovieMotionHumanTrunk.lean({
      toward: { type: "heading", azimuth: 90 }, shift: by, start: "start", end: "end",
      rise: { start: "start", end: "shifted" },
      fall: returnDuration === undefined ? 0 : { start: "release", end: "end" },
    })], { decisive: "shifted" });
  }

  /** Bend to a knee angle or hip drop and bear on both thighs during the hold. */
  export function crouch(props: {
    depth: IAutoMovieMotionHumanTrunk.Depth;
    pitch: number;
    descend: number;
    hold: number;
    ascend: number;
  }): IAutoMovieMotionHumanPlay {
    const { depth, pitch, descend, hold, ascend } = props;
    const layers: IAutoMovieMotionHumanOperand[] = [
      AutoMovieMotionHumanTrunk.crouch({
        start: "descend",
        end: "end",
        depth,
        pitch,
        rise: { start: "descend", end: "lowest" },
        fall: { start: "ascend", end: "end" },
      }),
    ];
    for (const side of ["left", "right"] as const)
      layers.push(AutoMovieMotionHumanBearing.bear({
        effector: { type: "hand", side, surface: "palm" },
        target: { type: "place", name: "segmentSkin", bone: `${side}UpperLeg`, child: `${side}LowerLeg`,
          inset: 0.5, outward: { x: 0, y: 0, z: 1 } }, start: "lowest", end: "ascend",
      }));
    return action(
      "crouch",
      {
        phases: [
          { name: "descend", length: descend },
          { name: "lowest", length: hold, still: true },
          { name: "ascend", length: ascend },
        ],
      },
      AutoMovieMotionHumanBase.stand(),
      layers,
      { decisive: "lowest" },
    );
  }

  export interface IPatSurface {
    hand: AutoMovieHumanSide;
    above: IAutoMovieMotionFrameTarget;
    target: IAutoMovieMotionFrameTarget;
    count: number;
    cycleSeconds: number;
    hold: number;
  }

  /** Repeat a palm stroke from the clearance frame to the contact and back. */
  export function patSurface(props: IPatSurface): IAutoMovieMotionHumanPlay {
    const { hand, above, target, count, cycleSeconds, hold } = props;
    const effector = { type: "hand", side: hand, surface: "palm" } as const;
    const pat: IAutoMovieMotionHumanOperand = AutoMovieMotionHumanRepeat.of({
      start: "start",
      end: "rest",
      count,
      cycleSeconds,
      firstEvent: "ready",
      stroke: {
        type: "between",
        from: { effector, target: above, align: "frame" },
        to: { effector, target, align: "contact" },
      },
    });
    return action(
      "patSurface",
      {
        phases: [
          {
            name: "pat",
            length: { type: "operation", operation: pat },
            fixed: true,
          },
          { name: "rest", length: hold, still: true },
        ],
      },
      AutoMovieMotionHumanBase.entered(),
      [pat],
      {},
    );
  }

  function action(
    name: string,
    timing: IAutoMovieMotionHumanPhases.ISequence<string, string>,
    support: IAutoMovieMotionHumanOperand | IAutoMovieMotionHumanPartEntered,
    layers: readonly IAutoMovieMotionHumanOperand[],
    policy: IAutoMovieMotionHumanPlay["law"]["policy"],
  ): IAutoMovieMotionHumanPlay {
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: support.type === "entered"
          ? support
          : { type: "input", operation: support.type, name: "support" },
        parts: [{ type: "inputs", name: "layers", over: ["base"] }],
        policy,
      },
      binding: {
        timing,
        ...(support.type === "entered" ? {} : { operands: { support } }),
        groups: { layers },
      },
    };
  }

  function gaze(
    name: string,
    { hold, ...props }: ILook,
  ): IAutoMovieMotionHumanPlay {
    const waiting: IAutoMovieMotionHumanPhases.IPhase<string>[] = props.cue === undefined
      ? []
      : [
          {
            name: "wait",
            length: {
              type: "latency",
              sense: props.cue === "seen" ? "seen" : "heard",
            },
            fixed: true,
            event: false,
          },
        ];
    return action(
      name,
      {
        phases: [
          ...waiting,
          { name: "turn", length: props.rise, fixed: true, event: false },
          { name: "dwell", length: hold, fixed: true, still: true },
          { name: "relax", length: props.fall, fixed: true },
        ],
        names: { dwell: "settled" },
      },
      AutoMovieMotionHumanBase.entered(),
      [
        AutoMovieMotionHumanLook.at({
          arrival: "gazeOn",
          ...props,
          start: "turn",
          end: "end",
        }),
      ],
      { family: "look", decisive: "settled" },
    );
  }
}
