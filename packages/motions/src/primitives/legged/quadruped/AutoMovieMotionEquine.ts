import type {
  AutoMovieQuadrupedLimb,
  IAutoMovieMotionEquine,
  IAutoMovieMotionLegged,
  IAutoMovieMotionMovementHitch,
  IAutoMovieMotionMovementLeggedAct,
  IAutoMovieMotionMovementLeggedPose,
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

  /**
   * Degrees one limb folds from its standing form, from the shoulder or hip down.
   *
   * The first swings the upper bone forward. The others close the elbow or
   * stifle, the carpus or hock and the fetlock. A negative value swings back or
   * opens.
   */
  export type IFold = readonly [number, number, number, number];

  /** Where a raised hoof is brought: its place and the frame it is read in. */
  export type IHoofGoal = Pick<IAutoMovieMotionLegged.IPoseReach, "point" | "frame">;

  /** The four hooves in the order they step, each named once. */
  export type IOrder = readonly [
    AutoMovieQuadrupedLimb, AutoMovieQuadrupedLimb, AutoMovieQuadrupedLimb, AutoMovieQuadrupedLimb,
  ];

  /**
   * Fold one limb in flight by its hinges.
   *
   * Every horse stands on a straight forearm and straight cannons. A bone that
   * stands straight down turns about the animal's right and a slanted one about
   * its left, so the signs below hold for a horse of any size.
   *
   * @todo Waits for a goal of a hoof in the trunk's frame while no foot is
   *   planted. Then the folded hooves are stated as places under the trunk and
   *   these angles and link names go.
   */
  function turnEquineLimb(
    limb: AutoMovieQuadrupedLimb,
    fold: IFold,
  ): NonNullable<IAutoMovieMotionLegged.IPoseKey["turns"]> {
    const fore: boolean = limb === "leftFore" || limb === "rightFore";
    return {
      [limb + (fore ? "Humerus" : "Femur")]: [-fold[0], 0, 0],
      [limb + (fore ? "Radius" : "Tibia")]: [fold[1], 0, 0],
      [limb + "Cannon"]: [fore ? -fold[2] : fold[2], 0, 0],
      [limb + "Pastern"]: [fold[3], 0, 0],
    };
  }

  /** One hoof off the ground at a goal while the other three bear. */
  function raised(
    limb: AutoMovieQuadrupedLimb,
    goal: IHoofGoal,
  ): Omit<IAutoMovieMotionLegged.IPoseKey, "time"> {
    return {
      posture: "stand",
      reaches: [{ effector: limb, ...goal }],
      bears: { [limb]: 0 },
    };
  }

  const LIMBS: readonly AutoMovieQuadrupedLimb[] = [
    "leftFore",
    "rightFore",
    "leftHind",
    "rightHind",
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

  /**
   * Refuse to go on: brace back on all four hooves with the haunches under the
   * body and the forehand high.
   *
   * A startle drops and draws back level. A baulk also slopes the trunk by
   * `pitch`, so the forelegs stand propped ahead of the shoulders.
   */
  export function baulk(
    props: IPlaced<IAutoMovieMotionEquine.ISetBack> & { drop: number; back: number },
  ): IAutoMovieMotionMovementLeggedAct {
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "stand",
      pitch: props.pitch,
      shift: { x: 0, y: -props.drop, z: -props.back },
    };
    return AutoMovieMotionLegged.keyed(props, [
      { ...key, share: 0 },
      { ...key, share: 1 },
    ]);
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
   * The pitches that define the airs on the haunches, degrees of the forehand
   * above level (IFCE Equipedia; Wikipedia, "Airs above the ground").
   */
  export const AIR_PITCH: Readonly<
    Record<IAutoMovieMotionEquine.IAir["air"], Readonly<{ min: number; max: number }>>
  > = {
    pesade: { min: 45, max: 45 },
    levade: { min: 30, max: 35 },
  };

  /** The fore hooves of a schooled air, both drawn up under the forearms. */
  export interface ITuck {
    /**
     * Metres each fore hoof hangs above its standing place.
     *
     * @exclusiveMinimum 0
     */
    up: number;

    /** Metres it is drawn back from its standing place. */
    back: number;
  }

  /**
   * Hold a school air: the forehand up over the haunches and both fore hooves
   * evenly drawn in.
   *
   * The pitch makes it a pesade or a levade ({@link AIR_PITCH}). A rear has
   * neither a set pitch nor drawn-in hooves.
   */
  export function air(
    props: IPlaced<IAutoMovieMotionEquine.IPitched> & { gather: number; tuck: ITuck },
  ): IAutoMovieMotionMovementLeggedAct {
    const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
      posture: "rear",
      pitch: props.pitch,
      reaches: (["leftFore", "rightFore"] as const).map(
        (effector: AutoMovieQuadrupedLimb) => ({
          effector,
          point: { x: 0, y: props.tuck.up, z: -props.tuck.back },
          frame: "rest" as const,
        }),
      ),
      stop: true,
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

  /**
   * Advance in repeated leaps on the haunches with both hinds folded in flight.
   *
   * The pitch is held through every leap; a levade's opens a courbette.
   */
  export function courbette(
    props: IPlaced<IAutoMovieMotionEquine.ICourbette> & {
      pitch: number; gather: number; tuckHind: IFold; length: number;
    },
  ): IAutoMovieMotionMovementLeggedAct {
    return AutoMovieMotionLegged.act(props, {
      type: "alternating",
      count: props.leaps,
      finish: "nextFirst",
      pair: [
        { posture: "rear", pitch: props.pitch },
        {
          posture: "rear",
          pitch: props.pitch,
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

  /**
   * Gather, leap, tuck the forelegs and kick both hind legs before landing.
   *
   * The hold is the flight, so its length fixes the height: the trunk rises by
   * `9.80665 * hold ** 2 / 8` metres.
   *
   * @todo Waits for a flight between contacts that is stated by its apex. Then
   *   the author gives the height of the leap and its time follows.
   */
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

  /** Step sideways one hoof at a time in the stated order. */
  export function stepAside(
    props: IPlaced<IAutoMovieMotionEquine.IStepAside> & { lift: number; order: IOrder },
  ): IAutoMovieMotionMovementLeggedAct {
    return AutoMovieMotionLegged.act(props, {
      type: "steps",
      limbs: LIMBS,
      lift: props.lift,
      count: 1,
      stride: { x: props.side === "left" ? props.width : -props.width, z: 0 },
      sequence: props.order.map((limb: AutoMovieQuadrupedLimb) => ({
        limbs: [limb],
      })),
    });
  }

  /**
   * Throw both hobbled fore hooves forward together and bring the hinds after
   * them, the first one named by `hind` or both at once.
   */
  export function hop(
    props: IPlaced<IAutoMovieMotionEquine.IHops> & {
      lift: number; pitch: number; hind: "left" | "right" | "together";
    },
  ): IAutoMovieMotionMovementLeggedAct {
    const hinds: readonly (readonly AutoMovieQuadrupedLimb[])[] =
      props.hind === "together"
        ? [["leftHind", "rightHind"]]
        : props.hind === "left"
          ? [["leftHind"], ["rightHind"]]
          : [["rightHind"], ["leftHind"]];
    return AutoMovieMotionLegged.act(props, {
      type: "steps",
      limbs: LIMBS,
      lift: props.lift,
      count: props.count,
      stride: { x: 0, z: props.length },
      sequence: [
        { limbs: ["leftFore", "rightFore"], pitch: props.pitch },
        ...hinds.map((limbs) => ({ limbs })),
      ],
    });
  }

  /**
   * Turn about the stated supports in rounds of hoof transfers, the hooves
   * stepping in the stated order in every round.
   */
  export function spin(
    props: IPlaced<IAutoMovieMotionEquine.ISpin> & { round: number; order: IOrder },
  ): IAutoMovieMotionMovementLeggedAct {
    return AutoMovieMotionLegged.keyed(props, [
      {
        share: 0,
        posture: "stand",
        heading: {
          degrees: props.degrees,
          round: props.round,
          about: props.about === "haunches"
            ? ["leftHind", "rightHind"]
            : ["leftFore", "rightFore", "leftHind", "rightHind"],
          steps: props.order,
        },
      },
    ]);
  }

  /**
   * Strike a target with one foreleg from a rear.
   *
   * The target is a place in the world or a site of another entity, which the
   * hoof follows while it moves.
   */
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

  /** Send both hind feet to their targets, each a place in the world or a site of another entity. */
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
   *
   * `chest` is the share of the rise at which it has rolled onto its chest.
   */
  export function fall(
    props: IPlaced<IAutoMovieMotionEquine.IFall> & {
      trajectory: NonNullable<IAutoMovieMotionMovementLeggedPose["trajectory"]>;
      chest: number;
    },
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
        { span: 2, share: props.chest, posture: "lie" },
        { span: 2, share: 1, posture: "stand", stop: true },
      ],
    };
  }

  /**
   * Rise from a side or the chest, as a newborn foal does.
   *
   * From a side, `chest` is the share of the rise at which it has rolled onto
   * its chest.
   */
  export function rise(
    props: Omit<IPlaced<IAutoMovieMotionEquine.IRise>, "side"> & (
      | { side?: undefined }
      | { side: "left" | "right"; chest: number }
    ),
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
              { span: 0, share: props.chest, posture: "lie", stop: false },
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

  /**
   * Lie down on the chest, roll onto a side when one is given, and rise.
   *
   * `rolled` gives the shares of the hold between which it lies on the side,
   * `from` before `to` and both inside the hold.
   *
   * @todo Waits for a rest of the trunk on the ground over limbs folded at every
   *   joint. Then the chest bears; today one joint of each leg folds and the
   *   horse rests on its carpi and hocks.
   */
  export function lie(
    props: Omit<IPlaced<IAutoMovieMotionEquine.ILie>, "side"> & (
      | { side?: undefined }
      | { side: "left" | "right"; rolled: { from: number; to: number } }
    ),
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
            ...[props.rolled.from, props.rolled.to].map((share: number) => ({
              posture: props.side === "left" ? "lieLeft" as const : "lieRight" as const,
              share,
              stop: true,
            })),
            { posture: "lie", share: 1, stop: true },
          ],
    );
  }

  /**
   * Hold one hoof up for a handler, still at a height over its place or in the
   * handler's hand or lap through the hold.
   *
   * @todo Waits for a goal that also turns the hoof. Then the sole faces up and
   *   back to the handler; today the joints' ranges decide how it is turned.
   */
  export function lift(
    props: IPlaced<IAutoMovieMotionEquine.ILimbed> & { goal: IHoofGoal },
  ): IAutoMovieMotionMovementLeggedAct {
    const key = { ...raised(props.limb, props.goal), stop: true };
    return AutoMovieMotionLegged.keyed(props, [
      { ...key, share: 0 },
      { ...key, share: 1 },
    ]);
  }

  /**
   * Swing one hind hoof forward toward the belly, at an insect or at whoever
   * stands beside, and set it down again. The hoof passes its goal once, at the
   * middle of the hold.
   */
  export function cowKick(
    props: IPlaced<IAutoMovieMotionEquine.ISided> & { goal: IHoofGoal },
  ): IAutoMovieMotionMovementLeggedAct {
    return AutoMovieMotionLegged.keyed(props, [
      { ...raised(`${props.side}Hind`, props.goal), share: 0.5 },
    ]);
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
          reaches: [
            { effector, point: { x: 0, y: 0, z: props.ahead }, frame: "rest" },
          ],
          bears: { [effector]: 0 },
        },
        {
          posture: "stand",
          reaches: [
            { effector, point: { x: 0, y: 0, z: -props.behind }, frame: "rest" },
          ],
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
        turns: {
          tail: [
            props.carriage === "raised" ? props.amplitude : -props.amplitude,
            0,
            0,
          ],
        },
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
      shakes: [
        {
          window: "hold",
          links: ["tail"],
          axis: "z",
          rate: props.rate,
          amplitude: props.amplitude,
        },
      ],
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
        {
          window: "act",
          links: ["neck"],
          amplitude: props.neck,
          rate: props.rate,
        },
        {
          window: "act",
          links: ["trunk"],
          amplitude: props.trunk,
          rate: props.rate,
        },
      ],
    });
  }

  /**
   * Where a horse's skin twitches from the touch.
   *
   * The middle lies 7.7 to 12.8 cm below the touch and from 6.6 cm ahead of it to
   * 3.1 cm behind (Essig et al. 2013, Am J Vet Res 74:1428-1432), here at the
   * middle of both ranges, metres.
   */
  export const TWITCH: Readonly<Pick<IAutoMovieMotionEquine.ITwitch, "offset">> = {
    offset: { down: 0.1025, forward: 0.0175 },
  };

  /**
   * Twitch the skin under a touch, the whole body standing.
   *
   * The twitch is local, and {@link TWITCH} holds its measured place. No opened
   * source gives how far a horse's skin slides, how soon it slides furthest or
   * when it lies still, so the author states all three.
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
   * The halter hitch, pass by pass.
   *
   * The end goes through the ring, across the front of both strands and behind
   * them, which closes a loop. A bight of the end is drawn through the loop, and
   * `locked` passes the end through that bight so that no tug frees it (The
   * Ashley Book of Knots, #1804; Animated Knots, "Halter Hitch").
   */
  export const HALTER_HITCH: Readonly<
    Record<"slipped" | "locked", IAutoMovieMotionMovementHitch.IPaced["crossings"]>
  > = {
    slipped: [
      { carry: "end", past: "anchor", way: "through" },
      { carry: "end", past: "strands", way: "across" },
      { carry: "end", past: "strands", way: "behind" },
      { carry: "bight", past: "loop", way: "through" },
    ],
    locked: [
      { carry: "end", past: "anchor", way: "through" },
      { carry: "end", past: "strands", way: "across" },
      { carry: "end", past: "strands", way: "behind" },
      { carry: "bight", past: "loop", way: "through" },
      { carry: "end", past: "bight", way: "through" },
    ],
  };

  /**
   * Tie the lead with a knot given by its crossings, such as
   * {@link HALTER_HITCH}, and untie it by its end.
   *
   * The handler supplies seconds per pass. A handler's hands follow the rope by
   * operations of their own.
   *
   * @todo Waits for a cord laid through any list of crossings. Then every knot plays
   *   as it stands; today the compiler lays the halter hitch and refuses the others.
   */
  export function tie(
    props: Omit<IAutoMovieMotionEquine.ITie, "pass" | "locked"> & IAutoMovieMotionMovementHitch.IPaced,
  ): IAutoMovieMotionMovementHitch {
    const { start, pass, crossings, ...rope } = props;
    return { type: "hitch", ...rope, passes: { start, pass, crossings } };
  }
}
