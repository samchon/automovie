import type {
  AutoMovieQuadrupedLimb,
  IAutoMovieMotionEquine,
  IAutoMovieMotionLegged,
  IAutoMovieMotionMovementHitch,
  IAutoMovieMotionMovementLeggedPose,
  IAutoMovieMotionMovementLeggedAct,
  IAutoMovieMotionMovementLeggedSpans,
  IAutoMovieMotionMovementRecurring,
} from "@automovie/interface";

import { AutoMovieMotionLegged } from "./AutoMovieMotionLegged";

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
  /** The model owns its anatomy. Keep only authored action fields from the ethogram. */
  export type IPlaced<Props> = Omit<Props, keyof IAutoMovieMotionEquine.ISubject | "trajectory"> &
    Pick<IAutoMovieMotionMovementLeggedPose, "model" | "table" | "ground" | "trajectory">;

  /** The local hinge changes of one limb from the proximal joint to the pastern. */
  export type IFold = readonly [number, number, number, number];

  function turnEquineLimb(
    limb: AutoMovieQuadrupedLimb,
    fold: IFold,
  ): NonNullable<IAutoMovieMotionLegged.IPoseKey["turns"]> {
    const fore: boolean = limb === "leftFore" || limb === "rightFore";
    return {
      [limb + (fore ? "Humerus" : "Femur")]: [fold[0], 0, 0],
      [limb + (fore ? "Radius" : "Tibia")]: [fold[1], 0, 0],
      [limb + "Cannon"]: [fold[2], 0, 0],
      [limb + "Pastern"]: [fold[3], 0, 0],
    };
  }

  function folded(
    props: AutoMovieMotionLegged.IAct,
    limb: AutoMovieQuadrupedLimb,
    fold: IFold,
  ): IAutoMovieMotionMovementLeggedAct {
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "stand",
      turns: turnEquineLimb(limb, fold),
      planted: LIMBS.filter((name) => name !== limb),
      bears: { [limb]: 0 },
      stop: true,
    };
    return AutoMovieMotionLegged.keyed(props, [{ ...key, share: 0 }, { ...key, share: 1 }]);
  }

  const LIMBS: readonly AutoMovieQuadrupedLimb[] = [
    "leftFore", "rightFore", "leftHind", "rightHind",
  ];

  /** Gather over the haunches and raise the forehand. */
  export function rear(
    props: IPlaced<IAutoMovieMotionEquine.IPitched> & { gather: number },
  ): IAutoMovieMotionMovementLeggedAct {
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "rear",
      pitch: props.pitch,
    };
    return AutoMovieMotionLegged.keyed(
      props,
      [
        { ...key, share: 0 },
        { ...key, share: 1 },
      ],
      { posture: "stand", shift: { x: 0, y: -props.gather, z: 0 } },
    );
  }

  /** Lower the forehand, then buck over the planted fore hooves. */
  export function buck(
    props: IPlaced<IAutoMovieMotionEquine.IBuck> & { gather: number; count: number },
  ): IAutoMovieMotionMovementLeggedAct {
    return AutoMovieMotionLegged.act(props, {
      type: "alternating",
      pair: [{ posture: "buck", pitch: -props.pitch }, { posture: "stand" }],
      count: props.count,
      finish: "first",
      gather: { posture: "stand", shift: { x: 0, y: -props.gather, z: 0 } },
    });
  }

  /** Move the body over the four planted hooves and back. */
  export function shift(
    props: IPlaced<IAutoMovieMotionEquine.IShift>,
  ): IAutoMovieMotionMovementLeggedAct {
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "stand",
      shift: props.shift,
    };
    return AutoMovieMotionLegged.keyed(props, [
      { ...key, share: 0 },
      { ...key, share: 1 },
    ]);
  }

  /** Drop and draw back with all four hooves planted. */
  export function startle(
    props: IPlaced<IAutoMovieMotionEquine.IPhases> & { drop: number; back: number },
  ): IAutoMovieMotionMovementLeggedAct {
    return shift({ ...props, shift: { x: 0, y: -props.drop, z: -props.back } });
  }

  /** Brace against forward movement by dropping and shifting back. */
  export function baulk(
    props: IPlaced<IAutoMovieMotionEquine.IPhases> & { drop: number; back: number },
  ): IAutoMovieMotionMovementLeggedAct {
    return startle(props);
  }

  /**
   * Set back against a rope: sit on the hocks with all four hooves planted, hold
   * and stand up again.
   */
  export function setBack(
    props: IPlaced<IAutoMovieMotionEquine.ISetBack>,
  ): IAutoMovieMotionMovementLeggedAct {
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "stand",
      pitch: props.pitch,
      stop: true,
    };
    return AutoMovieMotionLegged.keyed(props, [
      { ...key, share: 0 },
      { ...key, share: 1 },
    ]);
  }

  /**
   * How far each air raises the forehand, degrees. The levade is held at the
   * middle of its 30 to 35 (IFCE Equipedia; Wikipedia, "Airs above the ground").
   */
  const AIR_PITCH: Readonly<Record<IAutoMovieMotionEquine.IAir["air"], number>> = {
    pesade: 45,
    levade: 32.5,
  };

  /** Hold the forehand up over the haunches in the pesade or the levade. */
  export function air(
    props: IPlaced<IAutoMovieMotionEquine.IAir> & { gather: number },
  ): IAutoMovieMotionMovementLeggedAct {
    return rear({ ...props, pitch: AIR_PITCH[props.air] });
  }

  /** Advance in repeated leaps from the levade with both hinds folded in flight. */
  export function courbette(
    props: IPlaced<IAutoMovieMotionEquine.ICourbette> & { gather: number; tuckHind: IFold; length: number },
  ): IAutoMovieMotionMovementLeggedAct {
    return AutoMovieMotionLegged.act(props, {
      type: "alternating",
      count: props.leaps,
      finish: "nextFirst",
      pair: [
        { posture: "rear", pitch: AIR_PITCH.levade },
        {
          posture: "rear",
          pitch: AIR_PITCH.levade,
          planted: [],
          turns: {
            ...turnEquineLimb("leftHind", props.tuckHind),
            ...turnEquineLimb("rightHind", props.tuckHind),
          },
        },
      ],
      gather: { posture: "stand", shift: { x: 0, y: -props.gather, z: 0 } },
      advance: {
        length: props.length,
        landing: ["leftHind", "rightHind"],
        end: ["leftFore", "rightFore", "leftHind", "rightHind"],
      },
    });
  }

  /** Gather, leap, tuck the forelegs and kick both hind legs before landing. */
  export function capriole(
    props: IPlaced<IAutoMovieMotionEquine.IPhases> & { gather: number; tuckFore: IFold; kick: IFold },
  ): IAutoMovieMotionMovementLeggedAct {
    const gathered: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "stand",
      shift: { x: 0, y: -props.gather, z: 0 },
    };
    return AutoMovieMotionLegged.keyed(props, [
      { ...gathered, share: 0 },
      {
        posture: "stand",
        planted: [],
        turns: {
          ...turnEquineLimb("leftFore", props.tuckFore),
          ...turnEquineLimb("rightFore", props.tuckFore),
          ...turnEquineLimb("leftHind", props.kick),
          ...turnEquineLimb("rightHind", props.kick),
        },
        share: 0.5,
      },
      { ...gathered, share: 1 },
    ]);
  }

  /** Bow: one foreleg stretched forward on the ground, the other knelt. */
  export function bow(
    props: IPlaced<IAutoMovieMotionEquine.IBow>,
  ): IAutoMovieMotionMovementLeggedAct {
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
    return AutoMovieMotionLegged.keyed(props, [
      { ...key, share: 0 },
      { ...key, share: 1 },
    ]);
  }

  /**
   * Step sideways one hoof at a time: the near fore, the near hind, the far fore
   * and the far hind.
   */
  export function stepAside(
    props: IPlaced<IAutoMovieMotionEquine.IStepAside> & { lift: number },
  ): IAutoMovieMotionMovementLeggedAct {
    const far: "left" | "right" = props.side === "left" ? "right" : "left";
    return AutoMovieMotionLegged.act(props, {
      type: "steps", limbs: LIMBS, lift: props.lift,
      count: 1,
      stride: { x: props.side === "left" ? props.width : -props.width, z: 0 },
      sequence: (
        [`${props.side}Fore`, `${props.side}Hind`, `${far}Fore`, `${far}Hind`] as const
      ).map((limb: AutoMovieQuadrupedLimb) => ({ limbs: [limb] })),
    });
  }

  /** Lead with the forelegs and bring the left then right hind hoof forward. */
  export function hop(
    props: IPlaced<IAutoMovieMotionEquine.IHops> & { lift: number; pitch: number },
  ): IAutoMovieMotionMovementLeggedAct {
    return AutoMovieMotionLegged.act(props, {
      type: "steps", limbs: LIMBS, lift: props.lift,
      count: props.count,
      stride: { x: 0, z: props.length },
      sequence: [
        { limbs: ["leftFore", "rightFore"], pitch: props.pitch },
        { limbs: ["leftHind"] },
        { limbs: ["rightHind"] },
      ],
    });
  }

  /** Turn about the stated supports in rounds of ordered hoof transfers. */
  export function spin(
    props: IPlaced<IAutoMovieMotionEquine.ISpin> & { round: number },
  ): IAutoMovieMotionMovementLeggedAct {
    const outside: "left" | "right" = props.degrees > 0 ? "right" : "left";
    const inside: "left" | "right" = props.degrees > 0 ? "left" : "right";
    return AutoMovieMotionLegged.keyed(props, [{
      share: 0,
      posture: "stand",
      heading: {
        degrees: props.degrees,
        round: props.round,
        about: props.about === "haunches"
          ? ["leftHind", "rightHind"]
          : ["leftFore", "rightFore", "leftHind", "rightHind"],
        steps: [`${outside}Fore`, `${inside}Fore`, `${outside}Hind`, `${inside}Hind`],
      },
    }]);
  }

  /** Reach a world target with one foreleg from a rear. */
  export function strike(
    props: IPlaced<IAutoMovieMotionEquine.IStrike> & { pitch: number },
  ): IAutoMovieMotionMovementLeggedAct {
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "rear",
      pitch: props.pitch,
      reaches: [
        { effector: `${props.side}Fore`, point: props.point, frame: "world" },
      ],
    };
    return AutoMovieMotionLegged.keyed(props, [
      { ...key, share: 0 },
      { ...key, share: 1 },
    ]);
  }

  /** Send both hind feet to the named world points. */
  export function kick(
    props: IPlaced<IAutoMovieMotionEquine.IKick> & { pitch: number },
  ): IAutoMovieMotionMovementLeggedAct {
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "buck",
      pitch: -props.pitch,
      reaches: (["left", "right"] as const).map((side: "left" | "right") => ({
        effector: `${side}Hind`,
        point: props.points[side],
        frame: "world",
      })),
    };
    return AutoMovieMotionLegged.keyed(props, [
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
    props: IPlaced<IAutoMovieMotionEquine.IFall> & { trajectory: NonNullable<IAutoMovieMotionMovementLeggedPose["trajectory"]> },
  ): IAutoMovieMotionMovementLeggedSpans {
    const side: IAutoMovieMotionLegged.Posture =
      props.side === "left" ? "lieLeft" : "lieRight";
    return {
      type: "leggedSpans",
      model: props.model,
      table: props.table,
      ground: props.ground,
      trajectory: props.trajectory,
      start: props.start,
      spans: [
        { type: "length", seconds: props.drop },
        { type: "trajectoryEnd", wait: props.still },
        { type: "length", seconds: props.rise },
      ],
      keys: [
        { span: 0, share: 0, posture: "stand" },
        { span: 0, share: 1, posture: side, stop: true },
        { span: 1, share: 1, posture: side, stop: true },
        { span: 2, share: 0.5, posture: "lie" },
        { span: 2, share: 1, posture: "stand", stop: true },
      ],
    };
  }

  /** Rise from a side or the chest, as a newborn foal does. */
  export function rise(
    props: IPlaced<IAutoMovieMotionEquine.IRise>,
  ): IAutoMovieMotionMovementLeggedSpans {
    return {
      type: "leggedSpans",
      model: props.model,
      table: props.table,
      ground: props.ground,
      start: props.start,
      spans: [{ type: "length", seconds: props.rise }],
      keys:
        props.side === undefined
          ? [
              { span: 0, share: 0, posture: "lie", stop: true },
              { span: 0, share: 1, posture: "stand", stop: true },
            ]
          : [
              { span: 0, share: 0, posture: props.side === "left" ? "lieLeft" : "lieRight", stop: true },
              { span: 0, share: 0.5, posture: "lie", stop: false },
              { span: 0, share: 1, posture: "stand", stop: true },
            ],
    };
  }

  /** Kneel on both carpi over the planted hind hooves. */
  export function kneel(
    props: IPlaced<IAutoMovieMotionEquine.IPhases>,
  ): IAutoMovieMotionMovementLeggedAct {
    return AutoMovieMotionLegged.keyed(props, [
      { posture: "kneel", share: 0, stop: true },
      { posture: "kneel", share: 1, stop: true },
    ]);
  }

  /** Lie down on the chest, roll onto a side when one is given, and rise. */
  export function lie(
    props: IPlaced<IAutoMovieMotionEquine.ILie>,
  ): IAutoMovieMotionMovementLeggedAct {
    return AutoMovieMotionLegged.keyed(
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
    props: IPlaced<IAutoMovieMotionEquine.ILimbed> & { fold: IFold },
  ): IAutoMovieMotionMovementLeggedAct {
    return folded(props, props.limb, props.fold);
  }

  /** Swing one hind hoof forward toward the belly at an insect. */
  export function cowKick(
    props: IPlaced<IAutoMovieMotionEquine.ISided> & { fold: IFold },
  ): IAutoMovieMotionMovementLeggedAct {
    return folded(props, `${props.side}Hind`, props.fold);
  }

  /** Unload one hind foot and place it ahead of its standing position. */
  export function rest(
    props: IPlaced<IAutoMovieMotionEquine.ISided> & { forward: number },
  ): IAutoMovieMotionMovementLeggedAct {
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "stand",
      reaches: [
        {
          effector: `${props.side}Hind`,
          point: { x: 0, y: 0, z: props.forward },
          frame: "rest",
        },
      ],
      bears: { [`${props.side}Hind`]: 0 },
      stop: true,
    };
    return AutoMovieMotionLegged.keyed(props, [
      { ...key, share: 0 },
      { ...key, share: 1 },
    ]);
  }

  /** Scrape the ground with one fore hoof for the requested number of strokes. */
  export function paw(
    props: IPlaced<IAutoMovieMotionEquine.IPaw> & { ahead: number; behind: number },
  ): IAutoMovieMotionMovementLeggedAct {
    const effector: string = `${props.side}Fore`;
    return AutoMovieMotionLegged.act(props, {
      type: "alternating",
      count: props.strokes,
      finish: "second",
      pair: [
        {
          posture: "stand",
          reaches: [{ effector, point: { x: 0, y: 0, z: props.ahead }, frame: "rest" }],
          bears: { [effector]: 0 },
        },
        {
          posture: "stand",
          reaches: [{ effector, point: { x: 0, y: 0, z: -props.behind }, frame: "rest" }],
          bears: { [effector]: 0 },
        },
      ],
    });
  }

  /** Lift one hoof and strike down where it stood. */
  export function stamp(
    props: IPlaced<IAutoMovieMotionEquine.ILimbed> & { height: number },
  ): IAutoMovieMotionMovementLeggedAct {
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "stand",
      reaches: [
        {
          effector: props.limb,
          point: { x: 0, y: props.height, z: 0 },
          frame: "rest",
        },
      ],
      bears: { [props.limb]: 0 },
    };
    return AutoMovieMotionLegged.keyed(props, [
      { ...key, share: 0 },
      { ...key, share: 1 },
    ]);
  }

  /** Set both hind hooves behind the standing position and raise the tail. */
  export function campOut(
    props: IPlaced<IAutoMovieMotionEquine.IPhases> & { back: number; tail: number },
  ): IAutoMovieMotionMovementLeggedAct {
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "stand",
      reaches: ["leftHind", "rightHind"].map((effector: string) => ({
        effector,
        point: { x: 0, y: 0, z: -props.back },
        frame: "rest",
      })),
      turns: { tail: [props.tail, 0, 0] },
      stop: true,
    };
    return AutoMovieMotionLegged.keyed(props, [
      { ...key, share: 0 },
      { ...key, share: 1 },
    ]);
  }

  /** Hold the neck and head at the stated angles. */
  export function carry(
    props: IPlaced<IAutoMovieMotionEquine.IPhases> & { neck: number; head: number },
  ): IAutoMovieMotionMovementLeggedAct {
    const { neck, head } = props;
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "stand",
      turns: { neck: [neck, 0, 0], head: [head, 0, 0] },
      stop: true,
    };
    return AutoMovieMotionLegged.keyed(props, [
      { ...key, share: 0 },
      { ...key, share: 1 },
    ]);
  }

  /** Raise or clamp the tail, or swish it with the stated excursion and rate. */
  export function tail(
    props: IPlaced<IAutoMovieMotionEquine.IPhases> & { amplitude: number } & (
      | { carriage: "raised" | "clamped" }
      | { carriage: "swish"; rate: number }
    ),
  ): IAutoMovieMotionMovementLeggedAct {
    if (props.carriage !== "swish") {
      const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
        posture: "stand",
        turns: { tail: [props.carriage === "raised" ? props.amplitude : -props.amplitude, 0, 0] },
        stop: true,
      };
      return AutoMovieMotionLegged.keyed(props, [
        { ...key, share: 0 },
        { ...key, share: 1 },
      ]);
    }
    return AutoMovieMotionLegged.act(props, {
      type: "keyed",
      keys: [
        { posture: "stand", share: 0 },
        { posture: "stand", share: 1 },
      ],
      shakes: [{ window: "hold", links: ["tail"], axis: "z", rate: props.rate, amplitude: props.amplitude }],
    });
  }

  /** Shake the neck and trunk over the entire act. */
  export function shake(
    props: IPlaced<IAutoMovieMotionEquine.IPhases> & { neck: number; trunk: number; rate: number },
  ): IAutoMovieMotionMovementLeggedAct {
    return AutoMovieMotionLegged.act(props, {
      type: "keyed",
      keys: [],
      shakes: [
        { window: "act", links: ["neck"], amplitude: props.neck, rate: props.rate },
        { window: "act", links: ["trunk"], amplitude: props.trunk, rate: props.rate },
      ],
    });
  }

  /**
   * Where a horse's skin twitches from the touch, and when it slides furthest.
   *
   * The middle lies 7.7 to 12.8 cm below the touch and from 6.6 cm ahead of it to
   * 3.1 cm behind (Essig et al. 2013, Am J Vet Res 74:1428-1432), here at the
   * middle of both ranges, metres. The slide is greatest about 0.15 s after a
   * pinprick in the mouse (Ronzano et al. 2026, PMC13192636, figure 1B), seconds.
   */
  export const TWITCH: Readonly<Pick<IAutoMovieMotionEquine.ITwitch, "offset" | "rise">> = {
    offset: { down: 0.1025, forward: 0.0175 },
    rise: 0.15,
  };

  /**
   * Twitch the skin under a touch, the whole body standing.
   *
   * The twitch is local, and {@link TWITCH} holds the measured place and rise. No
   * opened source gives how far a horse's skin moves or when it lies still again.
   * A guinea pig's moves 1.2 mm (Borgens et al. 2002, J Exp Biol 205:1-12, table
   * 2).
   */
  export function twitch(
    props: IPlaced<IAutoMovieMotionEquine.ITwitch> & {
      /** The last film second it stands, no sooner than the skin lies still. */
      end: number;
    },
  ): IAutoMovieMotionMovementLeggedPose {
    const { at, offset, start, end, rise, duration, amplitude, ...subject } = props;
    return {
      type: "leggedPose",
      ...subject,
      keys: [
        { time: start, posture: "stand", stop: true },
        { time: end, posture: "stand", stop: true },
      ],
      twitches: [{ at, offset, start, rise, duration, amplitude }],
    };
  }

  /** Schedule the stated forms, frequencies and transitions for this standing horse. */
  export function idle(
    props: Omit<IAutoMovieMotionMovementRecurring, "type">,
  ): IAutoMovieMotionMovementRecurring {
    return { type: "recurring", ...props };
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
   * The handler supplies seconds per pass.
   */
  export function tie(
    props: IAutoMovieMotionEquine.ITie & { pass: number },
  ): IAutoMovieMotionMovementHitch {
    const { start, pass, locked, ...rope } = props;
    return {
      type: "hitch",
      ...rope,
      passes: {
        start,
        pass,
        crossings: [
          { carry: "end", past: "anchor", way: "through" },
          { carry: "end", past: "strands", way: "across" },
          { carry: "end", past: "strands", way: "behind" },
          { carry: "bight", past: "loop", way: "through" },
          ...(locked ? [{ carry: "end", past: "bight", way: "through" } as const] : []),
        ],
      },
    };
  }
}
