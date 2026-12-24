import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import type { DistributedOmit } from "../../../internal/gesture/DistributedOmit";
import { GESTURE_FACES } from "../../../internal/gesture/GESTURE_FACES";
import type { IHandPhrase } from "../../../internal/gesture/IHandPhrase";
import type { IHandPlace } from "../../../internal/gesture/IHandPlace";
import { besides } from "../../../internal/gesture/besides";
import { digitBend } from "../../../internal/gesture/digitBend";
import { gesturePlay } from "../../../internal/gesture/gesturePlay";
import { handGesture } from "../../../internal/gesture/handGesture";
import { handPhrase } from "../../../internal/gesture/handPhrase";
import { readPlace } from "../../../internal/gesture/readPlace";
import { twoStepGesture } from "../../../internal/gesture/twoStepGesture";
import type { handDigits } from "../../../internal/hand/handDigits";
import { supportedPlay } from "../../../internal/play/supportedPlay";
import { sided } from "../../../internal/social-act/sided";
import { AutoMovieMotionHumanFoot } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

const { other } = AutoMovieMotionHumanSide;

type Hand = IHandPhrase.IHand;
type Beat = IHandPhrase.IBeat;
type Gesture = handGesture.IGesture;

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/**
 * Snaps, drummed fingers, tapping feet and stretches.
 *
 * Each plays with free hands over whatever stand or seat the performer entered
 * on, except the tap of a standing foot, which shifts the weight first. Each hand
 * has a place of its own, which the author changes in part or as a whole. Named
 * manners are exported values spread into the parameters.
 *
 * @example
 *   ```ts
 *   AutoMovieMotionHumanGestureRestless.snapFingers({
 *     ...AutoMovieMotionHumanGestureRestless.SNAPS.eureka, side: "right", approach: 0.35,
 *   });
 *   ```
 */
export namespace AutoMovieMotionHumanGestureRestless {
  /**
   * Snap the fingers: the middle finger presses on the thumb and whips into the
   * palm with a flick of the wrist.
   *
   * @param props The hand, the snaps and the times.
   * @returns The play. The fingers are pressed at `press1`, `press2` and so on
   *   and strike at `snap1`, `snap2` and so on.
   */
  export function snapFingers(props: ISnap): IAutoMovieMotionHumanPlay {
    const { side, count, press, snap, reload, flickDegrees, approach, hold, retract, manner, body } = props;
    const at: IHandPlace = { ...SNAPPING, ...props.at };
    const wrist = side === "left" ? "leftHand" : "rightHand";
    const last: string = `snap${count}`;
    const leave: string = hold === undefined ? last : `${last}Leave`;
    const each: readonly number[] = Array.from(
      { length: count },
      (_, i) => i + 1,
    );
    return gesturePlay("snapFingers", handPhrase({
      beats: each.flatMap((n): readonly Beat[] => {
        const way = n === 1 ? approach : reload;
        return [
          {
            name: `press${n}`, hold: press, hands: [{ side, at, fingers: pressed(side) }],
            ...(way === undefined ? {} : { approach: way }),
          },
          {
            name: `snap${n}`, approach: snap, hands: [{ side, at, fingers: STRUCK }],
            ...(n === count && hold !== undefined ? { hold } : {}),
          },
        ];
      }),
      ...(retract === undefined ? {} : { retract }),
      ...(manner === undefined ? {} : { manner }),
    }), "snap1", [
      ...each.map((n) => {
        const end: string = n === count ? "end" : `press${n + 1}`;
        return AutoMovieMotionHumanPose.add<string>({
          angles: { [wrist]: [flickDegrees, 0, 0] }, start: `press${n}Leave`, end,
          rise: { start: `press${n}Leave`, end: `snap${n}` },
          fall: { start: n === count ? leave : `snap${n}`, end },
        });
      }),
      ...besides({ ...body, reached: "snap1", leave }),
    ]);
  }

  /** The parameters of {@link snapFingers}. */
  export interface ISnap extends Gesture {
    /** The hand. */
    readonly side: AutoMovieHumanSide;

    /**
     * The number of snaps.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly count: number;

    /**
     * Seconds the finger presses on the thumb.
     *
     * @exclusiveMinimum 0
     */
    readonly press: number;

    /**
     * Seconds of the strike itself.
     *
     * @exclusiveMinimum 0
     */
    readonly snap: number;

    /**
     * Seconds back from one strike to the next press.
     *
     * @exclusiveMinimum 0
     */
    readonly reload: number;

    /** Degrees the wrist flicks with the strike. */
    readonly flickDegrees: number;

    /** What differs from the snap's own place and turn of the hand; nothing when absent. */
    readonly at?: Partial<IHandPlace>;
  }

  /** Snaps by their meaning. The numbers are authored choices. */
  export const SNAPS = {
    eureka: {
      count: 1,
      press: 0.18,
      snap: 0.05,
      reload: 0.2,
      flickDegrees: 18,
      hold: 0.4,
      body: { face: GESTURE_FACES.eureka },
    },
    attention: {
      count: 2,
      press: 0.12,
      snap: 0.05,
      reload: 0.15,
      flickDegrees: 18,
      hold: 0.2,
      body: { face: GESTURE_FACES.stern },
    },
    rhythm: {
      count: 4,
      press: 0.15,
      snap: 0.05,
      reload: 0.3,
      flickDegrees: 15,
      body: { face: GESTURE_FACES.smile },
    },
  } as const satisfies Record<string, Omit<ISnap, "side">>;

  const SNAPPING: IHandPlace = {
    out: 1.05,
    up: 0.35,
    ahead: 0.9,
    fingers: { x: -0.4, y: 0.9, z: 0.5 },
    palm: { x: -1, y: 0.1, z: 0.2 },
  };

  function pressed(side: AutoMovieHumanSide): handDigits.Fingers {
    return [
      { type: "pose", digit: "thumb", flexion: [25, 25, 15] },
      { type: "pose", digit: "index", flexion: [20, 30, 15] },
      {
        type: "contact",
        digit: "middlePad",
        target: { type: "site", site: sided("thumbPad", side) },
      },
      { type: "pose", digit: "ring", flexion: [80, 90, 60] },
      { type: "pose", digit: "little", flexion: [80, 90, 60] },
    ];
  }

  /**
   * The middle finger on the ball of the thumb, which has slipped out from under it.
   *
   * @todo Waits for a digit that closes until it meets its own hand, a contact that leaves
   *   its place on the skin and its turn free. Then the middle finger strikes the ball of
   *   the thumb of every hand, and its three angles go.
   */
  export const STRUCK: handDigits.Fingers = [
    { type: "pose", digit: "thumb", flexion: [10, 10, 5] },
    { type: "pose", digit: "index", flexion: [20, 30, 15] },
    { type: "pose", digit: "middle", flexion: [85, 85, 50] },
    { type: "pose", digit: "ring", flexion: [80, 90, 60] },
    { type: "pose", digit: "little", flexion: [80, 90, 60] },
  ];

  /**
   * Drum the fingers on a surface, from the little finger to the index.
   *
   * @param props The hand, the surface, the rolls and the times.
   * @returns The play. The fingertips rest on the surface at `stroke`. The little
   *   finger drums from there, the others follow at `ring`, `middle` and `index`,
   *   and each comes to rest again at `littleEnd`, `ringEnd`, `middleEnd` and
   *   `indexEnd`.
   */
  export function drumFingers(props: IDrum): IAutoMovieMotionHumanPlay {
    const { side, surface, repeat, stagger, liftDegrees, approach, retract, manner, body } = props;
    const mark = (name: string, length: IHandPhrase.Way): Beat => ({
      name,
      hands: [],
      approach: length,
    });
    const after = (
      of: IAutoMovieMotionHumanPhases.Length,
    ): IAutoMovieMotionHumanPhases.Length =>
      ({ type: "split", of, lead: stagger, take: "rest" });
    const outward: number = side === "left" ? 1 : -1;
    const phrase = handPhrase({
      beats: [
        {
          name: "stroke", ...(approach === undefined ? {} : { approach }),
          hands: [{
            side,
            // The palm stands low behind the fingertips.
            at: {
              type: "proportional", of: surface, axes: "of",
              y: { shares: { handBreadth: 0.45 } }, z: { shares: { hand: -0.5 } },
              facing: { y: { x: 0, y: -1, z: -0.2 }, z: { x: 0, y: -0.2, z: 1 } },
            },
            fingers: [
              { type: "pose", digit: "thumb", flexion: [10, 10, 5] },
              ...DRUMMING.map(({ pad, across }) => ({
                type: "contact" as const, digit: pad,
                target: {
                  type: "proportional" as const, of: surface, axes: "of" as const,
                  x: { shares: { handBreadth: outward * across } },
                },
              })),
            ],
          }],
        },
        mark("ring", stagger), mark("middle", stagger), mark("index", stagger),
        // The little finger's rolls end that much after the other three have set in.
        mark("littleEnd", after(after(after({
          type: "paced", amount: repeat.count, pace: { amount: 1, seconds: repeat.cycle },
        })))),
        mark("ringEnd", stagger), mark("middleEnd", stagger), mark("indexEnd", stagger),
      ],
      ...(retract === undefined ? {} : { retract }),
      ...(manner === undefined ? {} : { manner }),
    });
    return gesturePlay("drumFingers", phrase, "stroke", [
      ...DRUMMING.map(({ digit, start, end }) => AutoMovieMotionHumanPose.add<string>({
        angles: digitBend([side], [digit], [-liftDegrees, 0, 0]), start, end, repeat: { count: repeat.count },
      })),
      ...besides({ ...body, reached: "stroke", leave: "indexEnd" }),
    ]);
  }

  /** The parameters of {@link drumFingers}. */
  export interface IDrum extends Omit<Gesture, "hold"> {
    /** The hand. */
    readonly side: AutoMovieHumanSide;

    /**
     * Where the middle of the fingertips rests: +Y out of the surface and +Z the way
     * the fingers point. A table, an armrest or the performer's own thigh.
     */
    readonly surface: IAutoMovieMotionFrameTarget;

    /** The number of rolls and the seconds from one to the next. */
    readonly repeat: IHandPhrase.IRepeat;

    /**
     * Seconds from one finger to the next. Three of them are shorter than all rolls
     * together.
     *
     * @exclusiveMinimum 0
     */
    readonly stagger: number;

    /** Degrees each finger lifts at its knuckle. */
    readonly liftDegrees: number;
  }

  /** Out of patience. The numbers are authored choices. */
  export const DRUM_FINGERS = {
    repeat: { count: 5, cycle: 0.625 },
    stagger: 0.1,
    liftDegrees: 20,
    body: { face: GESTURE_FACES.impatient },
  } as const satisfies Omit<IDrum, "side" | "surface">;

  /** The drumming fingers, where each rests across the hand toward the thumb, and when it drums. */
  const DRUMMING = [
    {
      digit: "Little",
      pad: "littlePad",
      across: 0.4,
      start: "stroke",
      end: "littleEnd",
    },
    {
      digit: "Ring",
      pad: "ringPad",
      across: 0.14,
      start: "ring",
      end: "ringEnd",
    },
    {
      digit: "Middle",
      pad: "middlePad",
      across: -0.12,
      start: "middle",
      end: "middleEnd",
    },
    {
      digit: "Index",
      pad: "indexPad",
      across: -0.38,
      start: "index",
      end: "indexEnd",
    },
  ] as const;

  /**
   * Tap a foot: the forefoot over its heel while standing on the other leg, or the
   * heel over the ball of the foot while seated.
   *
   * @param props The foot, the taps and the times.
   * @returns The play. The weight is over at `stroke`. A standing tap lifts the
   *   toes at `up1`, `up2` and so on and lands them at `tap1`, `tap2` and so on.
   */
  export function tapFoot(props: ITapFoot): IAutoMovieMotionHumanPlay {
    const { side, repeat, approach, retract, face, manner } = props;
    const last: string = `tap${repeat.count}`;
    if (props.form === "forefootTap") {
      const { clock } = handPhrase({
        beats: [{ name: "stroke", hands: [], approach }, ...tapBeats(repeat)],
        retract,
      });
      return supportedPlay({
        name: "tapFoot",
        ...(manner === undefined ? {} : { manner }),
        phases: clock.phases,
        base: standOn(other(side), props.weight, "stroke", last),
        work: [
          tapping(side, repeat, props.liftDegrees, "stroke"),
          ...besides({ ...(face === undefined ? {} : { face }), reached: "stroke", leave: last }),
        ],
        decisive: "tap1",
      });
    }
    return gesturePlay(
      "tapFoot",
      {
        clock: {
          phases: [
            { name: "prepare", length: approach },
            {
              name: "stroke",
              fixed: true,
              length: {
                type: "paced",
                amount: repeat.count,
                pace: { amount: 1, seconds: repeat.cycle },
              },
            },
            { name: "strokeEnd", length: retract },
          ],
          ...(manner === undefined ? {} : { manner }),
        },
        operations: [
          AutoMovieMotionHumanFoot.bounce<string>({
            side,
            start: "stroke",
            end: "strokeEnd",
            count: repeat.count,
            angle: props.liftDegrees,
          }),
        ],
      },
      "stroke",
      besides({
        ...(face === undefined ? {} : { face }),
        reached: "stroke",
        leave: "strokeEnd",
      }),
    );
  }

  /** The parameters of {@link tapFoot}. */
  export type ITapFoot = {
    /** The foot that taps. */
    readonly side: AutoMovieHumanSide;

    /** The number and the seconds of the taps. */
    readonly repeat: IHandPhrase.IRepeat;

    /** Degrees the toes, or the seated heel, come up. */
    readonly liftDegrees: number;

    /**
     * Seconds to settle before the first tap.
     *
     * @exclusiveMinimum 0
     */
    readonly approach: number;

    /**
     * Seconds back after the last tap.
     *
     * @exclusiveMinimum 0
     */
    readonly retract: number;

    /** The face at its fullest; still when absent. */
    readonly face?: besides.IBody["face"];
  } & Pick<Gesture, "manner"> & (
    | {
        /** Standing, the heel planted. */
        readonly form: "forefootTap";

        /**
         * How far the hips shift over the other foot, 0 between the feet and 1 over it.
         *
         * @minimum 0
         * @maximum 1
         */
        readonly weight: number;
      }
    | {
        /** Seated, the ball of the foot planted. */
        readonly form: "seatedHeelBounce";
      }
  );

  /** Impatient or nervous feet. The numbers are authored choices. */
  export const FOOT_TAPS = {
    forefootTap: {
      form: "forefootTap",
      repeat: { count: 6, cycle: 0.5 },
      liftDegrees: 12,
      weight: 0.5,
      approach: 0.5,
      retract: 0.5,
      face: GESTURE_FACES.impatient,
    },
    seatedHeelBounce: {
      form: "seatedHeelBounce",
      repeat: { count: 12, cycle: 0.25 },
      liftDegrees: 10,
      approach: 0.2,
      retract: 0.2,
    },
  } as const satisfies Record<string, DistributedOmit<ITapFoot, "side">>;

  /**
   * Wait with no patience left: the weight on one hip, a tapping foot, a look at
   * the wrist and a breath let out.
   *
   * @param props The foot, the arms, the watch and the times.
   * @returns The play. The arms are set at `stroke`, the taps are `up1`, `tap1`
   *   and so on, the wrist is up at `glance` and the arms are back at `resumed`.
   */
  export function impatientWait(
    props: IImpatientWait,
  ): IAutoMovieMotionHumanPlay {
    const { side, arms, weight, repeat, liftDegrees, watch, settle, sigh, body, manner } = props;
    const waiting: readonly Hand[] = WAITING[arms];
    const { clock, operations } = handPhrase({
      beats: [
        { name: "stroke", hands: waiting, approach: settle },
        ...tapBeats(repeat),
        ...(watch === undefined ? [] : [
          {
            name: "glance", approach: watch.lift, hold: watch.read,
            hands: [{
              side: watch.wrist, surface: "handBack", fingers: "eased", at: readPlace(watch.wrist, { ...READING, ...watch.at }),
            }],
          },
          { name: "resumed", approach: watch.lift, hands: waiting.filter((
            hand,
          ) => hand.side === watch.wrist) },
        ] satisfies readonly Beat[]),
        { name: "sighed", hands: [], approach: sigh.seconds },
      ],
      retract: settle,
    });
    const before: string = watch === undefined
      ? `tap${repeat.count}`
      : "resumed";
    return supportedPlay({
      name: "impatientWait",
      ...(manner === undefined ? {} : { manner }),
      phases: clock.phases,
      base: standOn(other(side), weight, "stroke", "sighed"),
      work: [
        ...operations,
        tapping(side, repeat, liftDegrees, "stroke"),
        ...(watch === undefined ? [] : [AutoMovieMotionHumanLook.at<string>({
          target: { type: "site", site: sided("wrist", watch.wrist) }, recruit: "head",
          start: `tap${repeat.count}`, end: "resumed",
        })]),
        // The chest fills and falls once.
        AutoMovieMotionHumanPose.add<string>({
          angles: {
            chest: [-sigh.degrees, 0, 0],
            leftShoulder: [0, sigh.degrees, 0], rightShoulder: [0, sigh.degrees, 0],
          },
          start: before, end: "sighed", repeat: { count: 1 },
        }),
        ...besides({ ...body, reached: "stroke", leave: "sighed" }),
      ],
      decisive: "tap1",
    });
  }

  /** The parameters of {@link impatientWait}. */
  export interface IImpatientWait extends Pick<Gesture, "manner" | "body"> {
    /** The foot that taps. */
    readonly side: AutoMovieHumanSide;

    /** `crossed` before the chest, or with the hands on the `hips`. */
    readonly arms: keyof typeof WAITING;

    /**
     * How far the hips shift over the other foot, 0 between the feet and 1 over it.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly weight: number;

    /** The number and the seconds of the taps. */
    readonly repeat: IHandPhrase.IRepeat;

    /** Degrees the toes come up. */
    readonly liftDegrees: number;

    /** A look at a watch after the taps; none when absent. */
    readonly watch?: {
      /** The arm that wears it. */
      readonly wrist: AutoMovieHumanSide;

      /** Seconds to raise the wrist, and to put it back. */
      readonly lift: number;

      /** Seconds the watch is read. */
      readonly read: number;

      /**
       * What differs from the place before the chest where the wrist is read; nothing when
       * absent. The back of the wrist is turned to the eyes from every place.
       */
      readonly at?: Partial<Omit<IHandPlace, "palm">>;
    };

    /**
     * Seconds the arms take to settle, and to come down.
     *
     * @exclusiveMinimum 0
     */
    readonly settle: number;

    /** The last deep breath: its seconds and the degrees the chest rises with it. */
    readonly sigh: { readonly seconds: number; readonly degrees: number };
  }

  /** The instants of a tapping forefoot, from the beat before them on. */
  function tapBeats({ count, cycle }: IHandPhrase.IRepeat): readonly Beat[] {
    const approach = { type: "part", of: cycle, share: 0.5 } as const;
    return Array.from({ length: count }, (_, i): readonly Beat[] => [
      { name: `up${i + 1}`, hands: [], approach },
      { name: `tap${i + 1}`, hands: [], approach },
    ]).flat();
  }

  /** A forefoot that taps over its planted heel on the instants of {@link tapBeats}. */
  function tapping(
    side: AutoMovieHumanSide,
    { count }: IHandPhrase.IRepeat,
    rise: number,
    start: string,
  ): IAutoMovieMotionHumanOperand<string> {
    return AutoMovieMotionHumanFoot.plant<string>({
      side, point: "heel", start, end: `tap${count}`, fall: 0,
      turns: [
        { time: start },
        ...Array.from({ length: count }, (
          _,
          i,
        ): readonly IAutoMovieMotionHumanFoot.ITurn<string>[] => [
          { time: `up${i + 1}`, rise }, { time: `tap${i + 1}` },
        ]).flat(),
      ],
    });
  }

  /** Both feet planted, the hips over one of them for a while. */
  function standOn(
    side: AutoMovieHumanSide,
    share: number,
    reached: string,
    leave: string,
  ): IAutoMovieMotionHumanOperand<string> {
    return AutoMovieMotionHumanBase.footwork<string>({
      start: "start",
      end: "end",
      steps: [],
      weight: [
        { time: "start", side, share: 0 },
        { time: reached, side, share },
        { time: leave, side, share },
        { time: "end", side, share: 0 },
      ],
    });
  }

  /** Waits for somebody late. The numbers are authored choices. */
  export const IMPATIENT_WAITS = {
    crossed: {
      arms: "crossed",
      weight: 0.5,
      repeat: { count: 4, cycle: 0.55 },
      liftDegrees: 12,
      watch: { wrist: "left", lift: 0.5, read: 0.6 },
      settle: 0.7,
      sigh: { seconds: 1.4, degrees: 5 },
      body: { face: GESTURE_FACES.impatient },
    },
    hips: {
      arms: "hips",
      weight: 0.5,
      repeat: { count: 6, cycle: 0.55 },
      liftDegrees: 12,
      settle: 0.6,
      sigh: { seconds: 1.4, degrees: 5 },
      body: { face: GESTURE_FACES.impatient },
    },
  } as const satisfies Record<string, Omit<IImpatientWait, "side">>;

  const WAITING = {
    crossed: [
      {
        side: "left",
        fingers: "eased",
        touch: true,
        at: { type: "site", site: "upperArmRight" },
      },
      {
        side: "right",
        fingers: "eased",
        touch: true,
        at: { type: "site", site: "upperArmLeft" },
      },
    ],
    hips: [
      {
        side: "left",
        fingers: "eased",
        touch: true,
        at: { type: "site", site: "hipLeft" },
      },
      {
        side: "right",
        fingers: "eased",
        touch: true,
        at: { type: "site", site: "hipRight" },
      },
    ],
  } as const satisfies Record<string, readonly Hand[]>;

  /** Before the chest, the forearm across it. */
  const READING: Omit<IHandPlace, "palm"> = {
    out: 0.1,
    up: 0.25,
    ahead: 0.95,
    fingers: { x: -1, y: 0.05, z: 0.1 },
  };

  /**
   * Stretch the way one does at a desk or on waking.
   *
   * @param props The form, how far the back bends and the times.
   * @returns The play. The stretch is fullest from `stroke` to `strokeLeave`; the
   *   overhead one joins the hands at `open` first, and the shoulders or the neck
   *   roll from `stroke` to `strokeEnd`.
   */
  export function casualStretch(props: IStretch): IAutoMovieMotionHumanPlay {
    if (props.form === "shoulderRoll") {
      const { repeat, liftDegrees, rollDegrees, approach, retract, body, manner } = props;
      const window = { start: "stroke", end: "strokeEnd" };
      return gesturePlay("casualStretch", {
        clock: {
          phases: [
            { name: "prepare", length: approach },
            {
              name: "stroke", fixed: true,
              length: { type: "paced", amount: repeat.count, pace: { amount: 1, seconds: repeat.cycle } },
            },
            { name: "strokeEnd", length: retract },
          ],
          ...(manner === undefined ? {} : { manner }),
        },
        // Up and down once while going back and forth once draws a loop.
        operations: [
          AutoMovieMotionHumanPose.add<string>({
            ...window, repeat: { count: repeat.count },
            angles: { leftShoulder: [0, liftDegrees, 0], rightShoulder: [0, liftDegrees, 0] },
          }),
          AutoMovieMotionHumanPose.add<string>({
            ...window, repeat: { count: repeat.count, opposite: true },
            angles: { leftShoulder: [rollDegrees, 0, 0], rightShoulder: [rollDegrees, 0, 0] },
          }),
        ],
      }, "stroke", besides({ ...body, reached: "stroke", leave: "strokeEnd" }));
    }
    if (props.form === "neckRoll") {
      const { way, repeat, bowDegrees, backDegrees, tiltDegrees, approach, retract, body, manner } = props;
      const roll = { start: "stroke", end: "strokeEnd" };
      // Half of every angle for the neck and half for the head.
      const bent = (
        flexion: number,
        tilt: number,
      ): Record<"neck" | "head", [number, number, number]> =>
        ({
          neck: [flexion / 2, tilt / 2, 0],
          head: [flexion / 2, tilt / 2, 0],
        });
      return gesturePlay("casualStretch", {
        clock: {
          phases: [
            { name: "prepare", length: approach },
            {
              name: "stroke", fixed: true,
              length: { type: "paced", amount: repeat.count, pace: { amount: 1, seconds: repeat.cycle } },
            },
            { name: "strokeEnd", length: retract },
          ],
          ...(manner === undefined ? {} : { manner }),
        },
        // The head is bowed throughout. From there it goes back once while it goes over one side
        // and then the other, which draws a circle.
        operations: [
          AutoMovieMotionHumanPose.add<string>({
            angles: bent(bowDegrees, 0), start: "start", end: "end",
            rise: { start: "start", end: "stroke" }, fall: { start: "strokeEnd", end: "end" },
          }),
          AutoMovieMotionHumanPose.add<string>({
            ...roll, repeat: { count: repeat.count }, angles: bent(-bowDegrees - backDegrees, 0),
          }),
          AutoMovieMotionHumanPose.add<string>({
            ...roll, repeat: { count: repeat.count, opposite: true },
            angles: bent(0, way === "left" ? tiltDegrees : -tiltDegrees),
          }),
        ],
      }, "stroke", besides({ ...body, reached: "stroke", leave: "strokeEnd" }));
    }
    const { chest, spine } = props.archDegrees;
    const arched = besides({
      reached: "stroke",
      leave: "strokeLeave",
      angles: { chest: [-chest, 0, 0], spine: [-spine, 0, 0] },
    });
    if (props.form === "backArch") return handGesture("casualStretch", props, SIDES.map((
      side,
    ): Hand => ({
      side, fingers: "eased", touch: true, at: { type: "site", site: sided("kidney", side) },
    })), undefined, arched);
    const { swayDegrees, from, to } = props;
    return twoStepGesture(
      "casualStretch",
      props,
      SIDES.map(
        (side): Hand => ({
          side,
          fingers: "clasped",
          at: { ...LACED_LOW, ...from },
        }),
      ),
      SIDES.map((side): Hand => ({ side, at: { ...LACED_HIGH, ...to } })),
      [
        ...arched,
        AutoMovieMotionHumanPose.add<string>({
          angles: { spine: [0, swayDegrees, 0] },
          start: "stroke",
          end: "strokeLeave",
          repeat: { count: 1, opposite: true },
        }),
      ],
    );
  }

  /** The parameters of {@link casualStretch}. */
  export type IStretch =
    | (twoStepGesture.ITwoStep & IPushedPlaces & {
        readonly hold: number;

        /** Joined hands pushed up over the head with the palms up. */
        readonly form: "overheadInterlaced";

        /** Degrees the upper and the lower back arch. */
        readonly archDegrees: Readonly<Record<"chest" | "spine", number>>;

        /** Degrees the trunk sways to either side at the top. */
        readonly swayDegrees: number;
      })
    | (Gesture & {
        readonly hold: number;

        /** The hands braced on the small of the back. */
        readonly form: "backArch";

        /** Degrees the upper and the lower back arch. */
        readonly archDegrees: Readonly<Record<"chest" | "spine", number>>;
      })
    | IShoulderRoll
    | INeckRoll;

  /** The two places of joined hands that are pushed out. */
  export interface IPushedPlaces {
    /** What differs from the place before the body where the hands are joined; nothing when absent. */
    readonly from?: Partial<IHandPlace>;

    /** What differs from the place they are pushed to; nothing when absent. */
    readonly to?: Partial<IHandPlace>;
  }

  /** The head rolled round on the neck: down to the chest, over one side, to the back and over the other. */
  export interface INeckRoll extends Pick<Gesture, "manner" | "body"> {
    readonly form: "neckRoll";

    /** The side the head goes to first. */
    readonly way: AutoMovieHumanSide;

    /** The number and the seconds of the circles. */
    readonly repeat: IHandPhrase.IRepeat;

    /** Degrees the head is bowed at the start and the end of each circle. */
    readonly bowDegrees: number;

    /** Degrees it lies back halfway. */
    readonly backDegrees: number;

    /** Degrees it lies over either side between the two. */
    readonly tiltDegrees: number;

    /**
     * Seconds to bow the head before the first circle.
     *
     * @exclusiveMinimum 0
     */
    readonly approach: number;

    /**
     * Seconds to raise it after the last circle.
     *
     * @exclusiveMinimum 0
     */
    readonly retract: number;
  }

  /** The shoulders rolled in loops, the hands as they are. */
  export interface IShoulderRoll extends Pick<Gesture, "manner" | "body"> {
    readonly form: "shoulderRoll";

    /** The number and the seconds of the loops. */
    readonly repeat: IHandPhrase.IRepeat;

    /** Degrees the shoulders rise. */
    readonly liftDegrees: number;

    /** Degrees they go forward and as much back. */
    readonly rollDegrees: number;

    /**
     * Seconds before the first loop.
     *
     * @exclusiveMinimum 0
     */
    readonly approach: number;

    /**
     * Seconds after the last loop.
     *
     * @exclusiveMinimum 0
     */
    readonly retract: number;
  }

  /** Stretches of an ordinary day. The numbers are authored choices. */
  export const STRETCHES = {
    overheadInterlaced: {
      form: "overheadInterlaced", approach: 0.6, move: 0.9, hold: 1.6, retract: 0.9,
      archDegrees: { chest: 12, spine: 6 }, swayDegrees: 5,
      body: { angles: { head: [-8, 0, 0] } },
    },

    /** The same with a yawn. */
    waking: {
      form: "overheadInterlaced", approach: 0.6, move: 1.1, hold: 1.8, retract: 0.9,
      archDegrees: { chest: 12, spine: 6 }, swayDegrees: 5,
      body: { angles: { head: [-10, 0, 0] }, face: GESTURE_FACES.yawn },
    },
    backArch: {
      form: "backArch", approach: 0.7, hold: 1.6, retract: 0.8, archDegrees: { chest: 14, spine: 7 },
      body: { angles: { head: [-8, 0, 0] } },
    },
    shoulderRoll: {
      form: "shoulderRoll", repeat: { count: 2, cycle: 1.2 }, liftDegrees: 14, rollDegrees: 10, approach: 0.2, retract: 0.3,
    },

    /** One short roll before a task. */
    neckRoll: {
      form: "neckRoll", way: "left", repeat: { count: 1, cycle: 1.2 }, bowDegrees: 18, backDegrees: 10, tiltDegrees: 15,
      approach: 0.35, retract: 0.4,
    },

    /** Slow, wide rolls of a stiff neck. */
    neckLoosening: {
      form: "neckRoll", way: "left", repeat: { count: 2, cycle: 3.2 }, bowDegrees: 32, backDegrees: 16, tiltDegrees: 26,
      approach: 0.8, retract: 0.9, body: { face: GESTURE_FACES.serene },
    },
  } as const satisfies Record<string, IStretch>;

  /**
   * The laced hands of a stretch and of cracked knuckles: folded before the body, the palms
   * to it, then over the crown with the palms up or ahead with the palms out.
   *
   * @todo Waits for a joining of the fingers that can name a hand of the acting performer
   *   without the performer's own name, as the laced hands of `joinedHands` do. Then one
   *   hand has the place, both close on each other, and the second place and the bent
   *   digits of `clasped` go.
   */
  const LACED_LOW: IHandPlace = {
    out: 0.12,
    up: 0,
    ahead: 0.9,
    fingers: { x: -1, y: 0.2, z: 0 },
    palm: { x: 0, y: 0, z: -1 },
  };
  const LACED_HIGH: IHandPlace = {
    from: { region: "crown" },
    out: 0.12,
    up: 1,
    ahead: 0,
    fingers: { x: -1, y: 0, z: 0 },
    palm: { x: 0, y: 1, z: 0 },
  };
  const LACED_OUT: IHandPlace = {
    out: 0.12,
    up: 0.1,
    ahead: 1.8,
    fingers: { x: -1, y: 0, z: 0 },
    palm: { x: 0, y: 0, z: 1 },
  };

  /**
   * Crack the knuckles: joined hands pushed out palms first, or one hand pressed
   * down on the fist of the other.
   *
   * @param props The form and the times.
   * @returns The play. The pushed hands are out from `stroke` to `strokeLeave`;
   *   the presses are deepest at `crack1`, `crack2` and so on.
   */
  export function crackKnuckles(props: ICrack): IAutoMovieMotionHumanPlay {
    if (props.form === "interlacedPush") return twoStepGesture("crackKnuckles", props,
      SIDES.map((side): Hand => ({ side, fingers: "clasped", at: { ...LACED_LOW, up: 0.1, ahead: 0.75, ...props.from } })),
      SIDES.map((side): Hand => ({ side, at: { ...LACED_OUT, ...props.to } })));
    const { fist, repeat, pressMetres } = props;
    const pressed: IHandPlace = { ...PRESSED_FIST, ...props.at };
    return handGesture(
      "crackKnuckles",
      props,
      [
        {
          side: fist,
          surface: "fist",
          fingers: "fist",
          events: "crack",
          at: pressed,
          to: { ...pressed, upMetres: (pressed.upMetres ?? 0) - pressMetres },
        },
        {
          side: other(fist),
          fingers: "eased",
          touch: true,
          at: { type: "site", site: sided("handBack", fist) },
        },
      ],
      repeat,
    );
  }

  /** The parameters of {@link crackKnuckles}. */
  export type ICrack =
    | (twoStepGesture.ITwoStep & IPushedPlaces & {
        readonly hold: number;

        /** Both hands joined and pushed ahead with the palms out. */
        readonly form: "interlacedPush";
      })
    | (Gesture & {
        /** One palm presses down the back of the other fist. */
        readonly form: "singleHandPress";

        /** The hand that is pressed. */
        readonly fist: AutoMovieHumanSide;

        /** The number and the seconds of the presses. */
        readonly repeat: IHandPhrase.IRepeat;

        /**
         * Metres each press goes down.
         *
         * @exclusiveMinimum 0
         */
        readonly pressMetres: number;

        /** What differs from the fist's own place before the first press; nothing when absent. */
        readonly at?: Partial<IHandPlace>;
      });

  /** Getting down to business. The numbers are authored choices. */
  export const CRACKS = {
    interlacedPush: {
      form: "interlacedPush",
      approach: 0.5,
      move: 0.4,
      hold: 0.8,
      retract: 0.6,
      body: { face: GESTURE_FACES.determined },
    },
    singleHandPress: {
      form: "singleHandPress",
      repeat: { count: 3, cycle: 0.45 },
      pressMetres: 0.025,
      approach: 0.45,
      hold: 0.3,
      body: { angles: { head: [0, 7, 0] }, face: GESTURE_FACES.determined },
    },
  } as const satisfies Record<string, DistributedOmit<ICrack, "fist">>;

  const PRESSED_FIST: IHandPlace = {
    out: 0.05,
    up: 0.05,
    ahead: 1,
    fingers: { x: -0.7, y: 0, z: 0.7 },
    palm: { x: 0, y: -1, z: 0 },
  };
}
