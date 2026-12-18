import type {
  AutoMovieQuadrupedLimb,
  IAutoMovieMotionEquine,
  IAutoMovieMotionLegged,
  IAutoMovieMotionMovementHitch,
  IAutoMovieMotionMovementLeggedPose,
  IAutoMovieMotionMovementRecurring,
  IAutoMovieVector3,
} from "@automovie/interface";

import { EQUINE_CARRIAGES } from "../../../internal/equine-posture/EQUINE_CARRIAGES";
import { EQUINE_FOLDS } from "../../../internal/equine-posture/EQUINE_FOLDS";
import { EQUINE_HABITS } from "../../../internal/equine-posture/EQUINE_HABITS";
import { EQUINE_STANDING_CHAIN } from "../../../internal/equine-posture/EQUINE_STANDING_CHAIN";
import { declareEquineAct } from "../../../internal/equine-posture/declareEquineAct";
import { declareEquineFold } from "../../../internal/equine-posture/declareEquineFold";
import { declareEquineSteps } from "../../../internal/equine-posture/declareEquineSteps";
import { turnEquineLimb } from "../../../internal/equine-posture/turnEquineLimb";

/**
 * Acts of a halted horse, each from a square stand to a square stand.
 *
 * A sit is `AutoMovieMotionQuadruped.sit`.
 *
 * The acts are those of the equine posture and weight-bearing ethogram (Animals
 * 2021), the Przewalski's horse ethogram (BMC Zoology 2022), the equine movement
 * and expression review (PMC7931104) and trained liberty work. Their amplitudes
 * are authored.
 */
export namespace AutoMovieMotionEquine {
  /**
   * Seconds each idle act of a standing horse lasts, shortest and longest, and
   * the gap between two: authored.
   *
   * A doze has no length here: standing drowsiness fills 58 % of a sleep cycle
   * of 31 min (Oliveira et al. 2026, doi:10.1038/s41598-026-73425-7, table 1),
   * so its caller gives the window.
   */
  export const HABITS: Readonly<
    Record<
      | "rest"
      | "swish"
      | "paw"
      | "stamp"
      | "shake"
      | "cowKick"
      | "yawn"
      | "flehmen"
      | "gap",
      readonly [number, number]
    >
  > = {
    rest: [8, 14],
    swish: [1.5, 3],
    paw: [2, 3.5],
    stamp: [0.6, 0.9],
    shake: [1.5, 2.5],
    cowKick: [0.8, 1.2],
    yawn: [2.5, 4],
    flehmen: [3, 5],
    gap: [1, 3],
  };

  /**
   * Rear: gather 0.06 m onto the haunches, then lift the forehand over the
   * planted hind hooves with the forelegs folded.
   */
  export function rear(
    props: IAutoMovieMotionEquine.IPitched,
  ): IAutoMovieMotionMovementLeggedPose {
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "rear",
      pitch: props.pitch,
    };
    return declareEquineAct(
      props,
      [
        { ...key, share: 0 },
        { ...key, share: 1 },
      ],
      { posture: "stand", shift: { x: 0, y: -0.06, z: 0 } },
    );
  }

  /**
   * Buck: lower the forehand 0.06 m, then lift the hindquarters over the planted
   * fore hooves. Several bucks make a run of crow hops.
   */
  export function buck(
    props: IAutoMovieMotionEquine.IBuck,
  ): IAutoMovieMotionMovementLeggedPose {
    const count: number = props.count ?? 1;
    return declareEquineAct(
      props,
      Array.from({ length: 2 * count - 1 }, (_, index: number) => ({
        ...(index % 2 === 0
          ? { posture: "buck" as const, pitch: -props.pitch }
          : { posture: "stand" as const }),
        share: count === 1 ? 0.5 : index / (2 * count - 2),
      })),
      { posture: "stand", shift: { x: 0, y: -0.06, z: 0 } },
    );
  }

  /** Move the body over the four planted hooves and back. */
  export function shift(
    props: IAutoMovieMotionEquine.IShift,
  ): IAutoMovieMotionMovementLeggedPose {
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "stand",
      shift: props.shift,
    };
    return declareEquineAct(props, [
      { ...key, share: 0 },
      { ...key, share: 1 },
    ]);
  }

  /**
   * Startle in place: drop 0.05 m and draw back 0.06 m over the planted hooves,
   * as horses answer a novel object (doi:10.5187/jast.2021.e51).
   */
  export function startle(
    props: IAutoMovieMotionEquine.IPhases,
  ): IAutoMovieMotionMovementLeggedPose {
    return shift({ ...props, shift: { x: 0, y: -0.05, z: -0.06 } });
  }

  /** Baulk: brace 0.12 m back and 0.02 m down against going forward. */
  export function baulk(
    props: IAutoMovieMotionEquine.IPhases,
  ): IAutoMovieMotionMovementLeggedPose {
    return shift({ ...props, shift: { x: 0, y: -0.02, z: -0.12 } });
  }

  /**
   * Set back against a rope: sit on the hocks with all four hooves planted, hold
   * and stand up again.
   */
  export function setBack(
    props: IAutoMovieMotionEquine.ISetBack,
  ): IAutoMovieMotionMovementLeggedPose {
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "stand",
      pitch: props.pitch,
      stop: true,
    };
    return declareEquineAct(props, [
      { ...key, share: 0 },
      { ...key, share: 1 },
    ]);
  }

  /**
   * Hold the forehand at 45 degrees in the pesade, or at 32.5 in the levade, the
   * middle of its 30 to 35 (IFCE Equipedia; Wikipedia, "Airs above the
   * ground").
   */
  export function air(
    props: IAutoMovieMotionEquine.IAir,
  ): IAutoMovieMotionMovementLeggedPose {
    return rear({ ...props, pitch: props.air === "pesade" ? 45 : 32.5 });
  }

  /**
   * Courbette: from the levade leap forward on the hind legs, 0.35 m a leap, the
   * forelegs off the ground until the last one lands.
   */
  export function courbette(
    props: IAutoMovieMotionEquine.ICourbette,
  ): IAutoMovieMotionMovementLeggedPose {
    const placed = (
      limbs: readonly AutoMovieQuadrupedLimb[],
      leaps: number,
    ): IAutoMovieMotionLegged.IPoseReach[] =>
      limbs.map((effector: AutoMovieQuadrupedLimb) => ({
        effector,
        point: { x: 0, y: 0, z: 0.35 * leaps },
        frame: "rest",
      }));
    return declareEquineAct(
      props,
      Array.from({ length: 2 * props.leaps + 1 }, (_, index: number) => ({
        posture: "rear" as const,
        pitch: 32.5,
        ...(index % 2 === 0
          ? { reaches: placed(["leftHind", "rightHind"], index / 2) }
          : {
              planted: [],
              turns: {
                ...turnEquineLimb("leftHind", EQUINE_FOLDS.tuckHind),
                ...turnEquineLimb("rightHind", EQUINE_FOLDS.tuckHind),
              },
            }),
        share: index / (2 * props.leaps),
      })),
      { posture: "stand", shift: { x: 0, y: -0.06, z: 0 } },
      {
        reaches: placed(
          ["leftFore", "rightFore", "leftHind", "rightHind"],
          props.leaps,
        ),
      },
    );
  }

  /**
   * Capriole: gather 0.06 m down, leap off all four legs for the hold, kick out
   * behind at the top and land where it took off.
   */
  export function capriole(
    props: IAutoMovieMotionEquine.IPhases,
  ): IAutoMovieMotionMovementLeggedPose {
    const gathered: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "stand",
      shift: { x: 0, y: -0.06, z: 0 },
    };
    return declareEquineAct(props, [
      { ...gathered, share: 0 },
      {
        posture: "stand",
        planted: [],
        turns: {
          ...turnEquineLimb("leftFore", EQUINE_FOLDS.tuckFore),
          ...turnEquineLimb("rightFore", EQUINE_FOLDS.tuckFore),
          ...turnEquineLimb("leftHind", EQUINE_FOLDS.kick),
          ...turnEquineLimb("rightHind", EQUINE_FOLDS.kick),
        },
        share: 0.5,
      },
      { ...gathered, share: 1 },
    ]);
  }

  /** Bow: one foreleg stretched forward on the ground, the other knelt. */
  export function bow(
    props: IAutoMovieMotionEquine.IBow,
  ): IAutoMovieMotionMovementLeggedPose {
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "kneel",
      reaches: [
        {
          effector: `${props.side}Fore`,
          point: { x: 0, y: 0, z: props.stretch },
          frame: "rest",
        },
      ],
      stop: true,
    };
    return declareEquineAct(props, [
      { ...key, share: 0 },
      { ...key, share: 1 },
    ]);
  }

  /**
   * Step sideways one hoof at a time: the near fore, the near hind, the far fore
   * and the far hind.
   */
  export function stepAside(
    props: IAutoMovieMotionEquine.IStepAside,
  ): IAutoMovieMotionMovementLeggedPose {
    const far: "left" | "right" = props.side === "left" ? "right" : "left";
    const point: IAutoMovieVector3 = {
      x: props.side === "left" ? props.width : -props.width,
      y: 0,
      z: 0,
    };
    return declareEquineSteps(
      props,
      (
        [`${props.side}Fore`, `${props.side}Hind`, `${far}Fore`, `${far}Hind`] as const
      ).map((limb: AutoMovieQuadrupedLimb) => ({ limbs: [limb], point })),
    );
  }

  /**
   * Hop forward in a fore hobble: both fores lifted and set down together, the
   * trunk raised 6 degrees, then the left and the right hind stepping up.
   */
  export function hop(
    props: IAutoMovieMotionEquine.IHops,
  ): IAutoMovieMotionMovementLeggedPose {
    return declareEquineSteps(
      props,
      Array.from({ length: props.count }, (_, index: number) => {
        const point: IAutoMovieVector3 = {
          x: 0,
          y: 0,
          z: props.length * (index + 1),
        };
        return [
          { limbs: ["leftFore", "rightFore"] as const, point, pitch: 6 },
          { limbs: ["leftHind"] as const, point },
          { limbs: ["rightHind"] as const, point },
        ];
      }).flat(),
    );
  }

  /**
   * Turn in place, at most 15 degrees a round of steps: the outside fore, the
   * inside fore, the outside hind and the inside hind.
   */
  export function spin(
    props: IAutoMovieMotionEquine.ISpin,
  ): IAutoMovieMotionMovementLeggedPose {
    const outside: "left" | "right" = props.degrees > 0 ? "right" : "left";
    const inside: "left" | "right" = props.degrees > 0 ? "left" : "right";
    return {
      ...declareEquineAct(props, []),
      keys: [
        { time: props.start, posture: "stand", stop: true },
        {
          time: props.start + props.entry,
          posture: "stand",
          heading: {
            degrees: props.degrees,
            round: 15,
            about:
              props.about === "haunches"
                ? ["leftHind", "rightHind"]
                : ["leftFore", "rightFore", "leftHind", "rightHind"],
            steps: [
              `${outside}Fore`,
              `${inside}Fore`,
              `${outside}Hind`,
              `${inside}Hind`,
            ],
          },
        },
        {
          time: props.start + props.entry + props.hold + props.exit,
          posture: "stand",
          stop: true,
        },
      ],
    };
  }

  /**
   * Strike at another horse with one foreleg from a rear of 30 degrees
   * (Przewalski's horse ethogram, BMC Zoology 2022, Table 3).
   */
  export function strike(
    props: IAutoMovieMotionEquine.IStrike,
  ): IAutoMovieMotionMovementLeggedPose {
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "rear",
      pitch: 30,
      reaches: [
        { effector: `${props.side}Fore`, point: props.point, frame: "world" },
      ],
    };
    return declareEquineAct(props, [
      { ...key, share: 0 },
      { ...key, share: 1 },
    ]);
  }

  /**
   * Kick at another horse with both hind hooves, the hindquarters raised 15
   * degrees over the planted fores (the same ethogram).
   */
  export function kick(
    props: IAutoMovieMotionEquine.IKick,
  ): IAutoMovieMotionMovementLeggedPose {
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "buck",
      pitch: -15,
      reaches: (["left", "right"] as const).map((side: "left" | "right") => ({
        effector: `${side}Hind`,
        point: props.points[side],
        frame: "world",
      })),
    };
    return declareEquineAct(props, [
      { ...key, share: 0 },
      { ...key, share: 1 },
    ]);
  }

  /**
   * Fall from a canter or gallop onto one side, slide to a stop, lie still and
   * rise. Only a trained horse falls, and only onto prepared ground (American
   * Humane, guidelines for filmed media).
   */
  export function fall(
    props: IAutoMovieMotionEquine.IFall,
  ): IAutoMovieMotionMovementLeggedPose {
    const side: IAutoMovieMotionLegged.Posture =
      props.side === "left" ? "lieLeft" : "lieRight";
    const still: number = props.trajectory.end + props.still;
    return {
      ...declareEquineAct({ ...props, entry: 0, hold: 0, exit: 0 }, []),
      trajectory: props.trajectory,
      keys: [
        { time: props.start, posture: "stand" },
        { time: props.start + props.drop, posture: side, stop: true },
        { time: still, posture: side, stop: true },
        { time: still + props.rise / 2, posture: "lie" },
        { time: still + props.rise, posture: "stand", stop: true },
      ],
    };
  }

  /** Rise from a side or the chest, as a newborn foal does. */
  export function rise(
    props: IAutoMovieMotionEquine.IRise,
  ): IAutoMovieMotionMovementLeggedPose {
    return {
      ...declareEquineAct({ ...props, entry: 0, hold: 0, exit: 0 }, []),
      keys: [
        ...(props.side === undefined
          ? []
          : [
              {
                time: props.start,
                posture:
                  props.side === "left"
                    ? ("lieLeft" as const)
                    : ("lieRight" as const),
                stop: true,
              },
            ]),
        {
          time:
            props.side === undefined
              ? props.start
              : (props.start + props.end) / 2,
          posture: "lie",
          stop: props.side === undefined,
        },
        { time: props.end, posture: "stand", stop: true },
      ],
    };
  }

  /** Kneel on both carpi over the planted hind hooves. */
  export function kneel(
    props: IAutoMovieMotionEquine.IPhases,
  ): IAutoMovieMotionMovementLeggedPose {
    return declareEquineAct(props, [
      { posture: "kneel", share: 0, stop: true },
      { posture: "kneel", share: 1, stop: true },
    ]);
  }

  /** Lie down on the chest, roll onto a side when one is given, and rise. */
  export function lie(
    props: IAutoMovieMotionEquine.ILie,
  ): IAutoMovieMotionMovementLeggedPose {
    return declareEquineAct(
      props,
      props.side === undefined
        ? [
            { posture: "lie", share: 0, stop: true },
            { posture: "lie", share: 1, stop: true },
          ]
        : [
            { posture: "lie", share: 0, stop: true },
            {
              posture: props.side === "left" ? "lieLeft" : "lieRight",
              share: 0.5,
              stop: true,
            },
            { posture: "lie", share: 1, stop: true },
          ],
    );
  }

  /** Hold one hoof up for a handler. */
  export function lift(
    props: IAutoMovieMotionEquine.ILimbed,
  ): IAutoMovieMotionMovementLeggedPose {
    return declareEquineFold(
      props,
      props.limb,
      props.limb === "leftFore" || props.limb === "rightFore"
        ? EQUINE_FOLDS.fore
        : EQUINE_FOLDS.hind,
    );
  }

  /** Swing one hind hoof forward toward the belly at an insect. */
  export function cowKick(
    props: IAutoMovieMotionEquine.ISided,
  ): IAutoMovieMotionMovementLeggedPose {
    return declareEquineFold(props, `${props.side}Hind`, EQUINE_FOLDS.cowKick);
  }

  /**
   * Rest one hind limb on its toe while the other bears the hindquarters, as the
   * stay apparatus lets a standing horse do.
   */
  export function rest(
    props: IAutoMovieMotionEquine.ISided,
  ): IAutoMovieMotionMovementLeggedPose {
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "stand",
      reaches: [
        {
          effector: `${props.side}Hind`,
          point: { x: 0, y: 0, z: 0.05 },
          frame: "rest",
        },
      ],
      bears: { [`${props.side}Hind`]: 0 },
      stop: true,
    };
    return declareEquineAct(props, [
      { ...key, share: 0 },
      { ...key, share: 1 },
    ]);
  }

  /**
   * Paw with one fore hoof: each stroke swings it 0.12 m ahead of its place and
   * scrapes it 0.08 m behind.
   */
  export function paw(
    props: IAutoMovieMotionEquine.IPaw,
  ): IAutoMovieMotionMovementLeggedPose {
    return declareEquineAct(
      props,
      Array.from({ length: 2 * props.strokes }, (_, index: number) => ({
        posture: "stand" as const,
        reaches: [
          {
            effector: `${props.side}Fore`,
            point: { x: 0, y: 0, z: index % 2 === 0 ? 0.12 : -0.08 },
            frame: "rest" as const,
          },
        ],
        bears: { [`${props.side}Fore`]: 0 },
        share: index / (2 * props.strokes - 1),
      })),
    );
  }

  /** Lift one hoof 0.12 m and strike it down where it stood. */
  export function stamp(
    props: IAutoMovieMotionEquine.ILimbed,
  ): IAutoMovieMotionMovementLeggedPose {
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "stand",
      reaches: [
        {
          effector: props.limb,
          point: { x: 0, y: 0.12, z: 0 },
          frame: "rest",
        },
      ],
      bears: { [props.limb]: 0 },
    };
    return declareEquineAct(props, [
      { ...key, share: 0 },
      { ...key, share: 1 },
    ]);
  }

  /**
   * Camp out: stand with both hind hooves 0.2 m behind their places and the tail
   * raised, as for urination.
   */
  export function campOut(
    props: IAutoMovieMotionEquine.IPhases,
  ): IAutoMovieMotionMovementLeggedPose {
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "stand",
      reaches: ["leftHind", "rightHind"].map((effector: string) => ({
        effector,
        point: { x: 0, y: 0, z: -0.2 },
        frame: "rest",
      })),
      turns: { tail: [40, 0, 0] },
      stop: true,
    };
    return declareEquineAct(props, [
      { ...key, share: 0 },
      { ...key, share: 1 },
    ]);
  }

  /** Carry the neck and head in a doze, the flehmen or a yawn. */
  export function carry(
    props: IAutoMovieMotionEquine.ICarry,
  ): IAutoMovieMotionMovementLeggedPose {
    const [neck, head] = EQUINE_CARRIAGES[props.carriage];
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "stand",
      turns: { neck: [neck, 0, 0], head: [head, 0, 0] },
      stop: true,
    };
    return declareEquineAct(props, [
      { ...key, share: 0 },
      { ...key, share: 1 },
    ]);
  }

  /**
   * Raise the tail 40 degrees, clamp it 15 degrees down, or swish it 30 degrees
   * to each side once a second.
   */
  export function tail(
    props: IAutoMovieMotionEquine.ITail,
  ): IAutoMovieMotionMovementLeggedPose {
    if (props.carriage !== "swish") {
      const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
        posture: "stand",
        turns: { tail: [props.carriage === "raised" ? 40 : -15, 0, 0] },
        stop: true,
      };
      return declareEquineAct(props, [
        { ...key, share: 0 },
        { ...key, share: 1 },
      ]);
    }
    return {
      ...declareEquineAct(props, [
        { posture: "stand", share: 0 },
        { posture: "stand", share: 1 },
      ]),
      shakes: [
        {
          links: ["tail"],
          axis: "z",
          rate: 1,
          amplitude: 30,
          start: props.start + props.entry,
          end: props.start + props.entry + props.hold,
        },
      ],
    };
  }

  /**
   * Shake the whole body at 3 cycles a second, the neck 25 degrees each way and
   * the trunk 6, all four hooves planted.
   */
  export function shake(
    props: IAutoMovieMotionEquine.IPhases,
  ): IAutoMovieMotionMovementLeggedPose {
    const window: Pick<
      IAutoMovieMotionLegged.IPoseShake,
      "start" | "end" | "rate"
    > = {
      start: props.start,
      end: props.start + props.entry + props.hold + props.exit,
      rate: 3,
    };
    return {
      ...declareEquineAct(props, []),
      shakes: [
        { ...window, links: ["neck"], amplitude: 25 },
        { ...window, links: ["trunk"], amplitude: 6 },
      ],
    };
  }

  /**
   * Twitch the skin under a touch, the whole body standing.
   *
   * The twitch is local. Its middle lies 7.7 to 12.8 cm below the touch and from
   * 6.6 cm ahead of it to 3.1 cm behind (Essig et al. 2013, Am J Vet Res
   * 74:1428-1432); the middle of both ranges is taken. It is greatest about 0.15 s
   * after a pinprick in the mouse (Ronzano et al. 2026, PMC13192636, figure 1B).
   * No opened source gives how far a horse's skin moves or when it lies still
   * again, so the caller states both. A guinea pig's moves 1.2 mm (Borgens et al.
   * 2002, J Exp Biol 205:1-12, table 2).
   */
  export function twitch(
    props: IAutoMovieMotionEquine.ITwitch,
  ): IAutoMovieMotionMovementLeggedPose {
    const { at, offset, start, rise, duration, amplitude, ...subject } = props;
    return {
      type: "leggedPose",
      ...subject,
      keys: [
        { time: start, posture: "stand", stop: true },
        { time: start + duration, posture: "stand", stop: true },
      ],
      twitches: [
        {
          at,
          offset: offset ?? {
            down: (0.077 + 0.128) / 2,
            forward: (0.066 - 0.031) / 2,
          },
          start,
          rise: rise ?? 0.15,
          duration,
          amplitude,
        },
      ],
    };
  }

  /**
   * Stand idle, each habit as often as horses were observed at it.
   *
   * Standing, stepping and shifting weight follow one another by their observed
   * shares: standing follows 90 % of steps and 81 % of shifts (Anderson, thesis,
   * University of Melbourne, table 2:7). No source gives an order for the rest.
   */
  export function idle(
    props: IAutoMovieMotionEquine.IIdle,
  ): IAutoMovieMotionMovementRecurring {
    const { acts, feet, ...window } = props;
    return {
      type: "recurring",
      ...window,
      chain:
        feet === undefined
          ? undefined
          : EQUINE_STANDING_CHAIN.map((state) => ({
              ...state,
              forms: state.id === "stand" ? [] : feet[state.id],
            })),
      acts: (Object.keys(acts) as IAutoMovieMotionEquine.Habit[]).flatMap(
        (habit: IAutoMovieMotionEquine.Habit) => {
          const forms = acts[habit];
          return forms === undefined
            ? []
            : [{ forms, often: EQUINE_HABITS[habit] }];
        },
      ),
    };
  }

  /**
   * Tie the lead with a halter hitch and untie it by its end.
   *
   * The end goes through the ring, across the front of both strands and behind
   * them, which closes a loop. A bight of the end is drawn through the loop and
   * the end may then lock it (The Ashley Book of Knots, #1804; Animated Knots,
   * "Halter Hitch", which also gives the ring's height and the length of lead).
   * A handler's hands follow the rope by operations of their own.
   *
   * No source times a hitch in rope. A pass defaults to half of a surgeon's
   * square knot in suture, 4.65 s for its two throws in practised hands; an
   * intern takes 7.17 s (Jiang 2018, UC San Diego, eScholarship qt6t83563g).
   */
  export function tie(
    props: IAutoMovieMotionEquine.ITie,
  ): IAutoMovieMotionMovementHitch {
    const { start, pass = 4.65 / 2, locked, ...rope } = props;
    const passes: Pick<
      IAutoMovieMotionMovementHitch.IPass,
      "carry" | "past" | "way"
    >[] = [
      { carry: "end", past: "anchor", way: "through" },
      { carry: "end", past: "strands", way: "across" },
      { carry: "end", past: "strands", way: "behind" },
      { carry: "bight", past: "loop", way: "through" },
    ];
    if (locked) passes.push({ carry: "end", past: "bight", way: "through" });
    return {
      type: "hitch",
      ...rope,
      passes: passes.map((step, index: number) => ({
        ...step,
        start: start + index * pass,
        end: start + (index + 1) * pass,
      })),
    };
  }
}
