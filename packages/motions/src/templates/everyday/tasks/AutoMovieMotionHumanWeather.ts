import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTemplateParams,
} from "@automovie/interface";

import { CARRIAGE_FACES } from "../../../internal/carriage/CARRIAGE_FACES";
import type { ICarriage } from "../../../internal/carriage/ICarriage";
import { carriedWalk } from "../../../internal/carriage/carriedWalk";
import { GESTURE_FACES } from "../../../internal/gesture/GESTURE_FACES";
import type { IHandPhrase } from "../../../internal/gesture/IHandPhrase";
import type { IHandPlace } from "../../../internal/gesture/IHandPlace";
import { handGesture } from "../../../internal/gesture/handGesture";
import { handPlace } from "../../../internal/gesture/handPlace";
import { PINCHING } from "../../../internal/hand/PINCHING";
import { idlePlay } from "../../../internal/idle/idlePlay";
import { besideSole } from "../../../internal/play/besideSole";
import { tippedPlace } from "../../../internal/weather/tippedPlace";
import { drivenBeat } from "../../../internal/work/drivenBeat";
import { handledBeat } from "../../../internal/work/handledBeat";
import { workPlay } from "../../../internal/work/workPlay";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanIdle } from "./AutoMovieMotionHumanIdle";

type Operand = IAutoMovieMotionHumanOperand<string>;

/**
 * Somebody out in the weather: under an umbrella, in the cold, in the heat and against
 * the wind.
 *
 * Directions of rain and wind are degrees from the performer's facing, positive to
 * their left.
 */
export namespace AutoMovieMotionHumanWeather {
  /** What the stages of an umbrella share. */
  export interface IUmbrella extends IAutoMovieMotionHumanTemplateParams {
    /** The umbrella, held by its grip as the action starts. */
    umbrella: string;

    /** The hand that holds it. */
    hand: AutoMovieHumanSide;
  }

  /** Push the runner up the shaft and raise the canopy, or draw it down again. */
  export type IRunner = ISlid & (
    | {
      stage: "open";

      /** Metres the runner goes up the shaft from where it stands, as the model has it. */
      travel: number;
    }
    | {
      /** The runner goes back to its own zero, where the canopy is folded. */
      stage: "close";
    }
  );

  /** Keep the canopy over the head, on the spot or on a walk. */
  export interface ICarry extends IUmbrella {
    stage: "carry";

    /** Where to walk, or the seconds to stand. */
    on: { type: "walk"; route: carriedWalk.IRoute } | { type: "stand"; hold: number };

    /** The bearing meanwhile; `UNDER_UMBRELLA` when absent. */
    carriage?: ICarriage;

    /** Where the rain comes from, and the degrees the shaft tips to it; upright when absent. */
    rain?: tippedPlace.ITip;
  }

  /** Shake the water off, the canopy down and away from the legs. */
  export interface IShake extends IUmbrella {
    stage: "shakeDry";

    /**
     * How many shakes.
     *
     * @minimum 1
     * @multipleOf 1
     */
    count: number;

    /**
     * Seconds to lower the umbrella, of all shakes, and to bring it back.
     *
     * @exclusiveMinimum 0
     */
    seconds: { lower: number; shake: number; back: number };
  }

  interface ISlid extends IUmbrella {
    /** The joint of the runner and the site the hand takes it by; both named `runner`, as those of the archetypes' umbrella are, when absent. */
    runner?: Pick<drivenBeat.IDriven, "articulation" | "handle">;

    /**
     * Seconds to bring the umbrella before the body, to take the runner, to move it, to
     * stay on it, to let go, and to raise or lower the umbrella.
     *
     * @exclusiveMinimum 0
     */
    seconds: { bring: number; take: number; slide: number; settle: number; withdraw: number; raise: number };

    /**
     * Seconds it is kept there.
     *
     * @exclusiveMinimum 0
     */
    hold: number;
  }

  /**
   * Where the grip of an umbrella is held in each stage: `fingers` is the way up the
   * shaft and `palm` the side of the handle the palm lies on. The numbers are authored
   * choices.
   */
  export const UMBRELLA_PLACES = {
    /** Before the body, the shaft ahead and up. */
    ready: { fingers: { x: 0.1, y: 0.8, z: 0.6 }, palm: { x: 0, y: 0.6, z: -0.8 }, from: { side: "hip" }, out: -0.2, up: 0.5, ahead: 1 },

    /** The shaft down and ahead, clear of the legs. */
    down: { fingers: { x: 0.2, y: -0.5, z: 0.9 }, palm: { x: 0, y: 0.9, z: 0.5 }, from: { side: "hip" }, out: 0.3, up: 0.3, ahead: 1.1 },

    /** The far end of a shake. */
    flicked: { fingers: { x: 0.2, y: -0.1, z: 1 }, palm: { x: 0, y: 1, z: 0.1 }, from: { side: "hip" }, out: 0.3, up: 0.5, ahead: 1.2 },
  } as const satisfies Readonly<Record<string, IHandPlace>>;

  /** The grip of an umbrella over the head, before the shoulder. The numbers are authored choices. */
  export const UMBRELLA_OVERHEAD: Omit<IHandPlace, "fingers" | "palm"> = {
    from: { side: "shoulder" },
    out: -0.35,
    up: -0.25,
    ahead: 0.75,
  };

  /** A plain bearing under an umbrella. The numbers are authored choices. */
  export const UNDER_UMBRELLA: ICarriage = {
    settle: 0.4,
    release: 0.4,
    angles: { leftShoulder: [3, 4, 0], rightShoulder: [3, 4, 0] },
  };

  /**
   * Open an umbrella, go or stand under it, shake it dry or close it.
   *
   * @param props The stage, the umbrella, the hand and the times.
   * @returns The play. An opened umbrella is over the head at `raised`, a closed one is
   *   down at `lowered`, and the hand keeps it in every stage.
   */
  export function umbrellaCycle(
    props: IRunner | ICarry | IShake,
  ): IAutoMovieMotionHumanPlay {
    switch (props.stage) {
      case "carry":
        return underUmbrella(props);
      case "shakeDry":
        return shaken(props);
      case "open":
      case "close":
        return slid(props);
    }
  }

  /** Warm oneself on the spot, or walk hunched against the cold. */
  export type IWarm =
    | ({ variant: "hugTorso" } & Parameters<typeof AutoMovieMotionHumanIdle.coldShiver>[0])
    | ({ variant: "warmHands" } & Parameters<typeof AutoMovieMotionHumanIdle.coldShiver>[0])
    | { variant: "hunchedWalk"; route: carriedWalk.IRoute; carriage: ICarriage };

  /**
   * Shiver and get warm: rub the arms round the body, rub and breathe on the hands, or
   * walk drawn in.
   *
   * @param props The way, such as one of {@link WARMING}, with its seconds or its route.
   * @returns The play. A rub is there from `rubHeld` to `rubLeave`.
   */
  export function coldShiverAndWarm(props: IWarm): IAutoMovieMotionHumanPlay {
    if (props.variant === "hunchedWalk")
      return carriedWalk({ name: "coldShiverAndWarm", route: props.route, carriage: props.carriage });
    const { variant: _, ...idle } = props;
    return {
      ...AutoMovieMotionHumanIdle.coldShiver(idle),
      name: "coldShiverAndWarm",
    };
  }

  function slid(props: IRunner): IAutoMovieMotionHumanPlay {
    const { umbrella, hand, runner: { articulation, handle } = {
      articulation: "runner",
      handle: "runner",
    }, seconds, hold } = props;
    const opens: boolean = props.stage === "open";
    const ended: string = opens ? "raised" : "lowered";
    const runner = drivenBeat(
      {
        name: "runner",
        prop: umbrella,
        articulation,
        handle,
        hand: AutoMovieMotionHumanSide.other(hand),
        reach: seconds.take,
        travels: [
          {
            name: opens ? "opened" : "closed",
            travel: props.stage === "open" ? props.travel : "rest",
            seconds: seconds.slide,
          },
        ],
        settle: seconds.settle,
        withdraw: seconds.withdraw,
      },
      "ready",
      "freed",
    );
    return workPlay({
      ...sharedOf(props),
      name: "umbrellaCycle",
      decisive: opens ? "opened" : "closed",
      beats: [
        { phases: [{ name: "start", length: seconds.bring }], operations: [] },
        runner,
        {
          phases: [
            { name: "freed", length: seconds.raise },
            { name: ended, length: hold, still: true },
          ],
          operations: [
            AutoMovieMotionHumanReach.arm<string>({
              side: hand,
              stages: [
                goal(
                  umbrella,
                  "ready",
                  "freed",
                  handPlace(hand, UMBRELLA_PLACES.ready),
                ),
                goal(
                  umbrella,
                  ended,
                  "end",
                  opens
                    ? tippedPlace({ side: hand, at: UMBRELLA_OVERHEAD })
                    : handPlace(hand, UMBRELLA_PLACES.down),
                ),
              ],
            }),
          ],
        },
      ],
    });
  }

  function underUmbrella(props: ICarry): IAutoMovieMotionHumanPlay {
    const { umbrella, hand, on, rain, carriage = UNDER_UMBRELLA } = props;
    const more: readonly Operand[] = [
      AutoMovieMotionHumanReach.arm<string>({
        side: hand,
        stages: [
          goal(
            umbrella,
            "carried",
            "end",
            tippedPlace({
              side: hand,
              at: UMBRELLA_OVERHEAD,
              ...(rain === undefined ? {} : { tip: rain }),
            }),
          ),
        ],
      }),
    ];
    if (on.type === "walk") return carriedWalk({
      name: "umbrellaCycle", route: { ...on.route, ...sharedOf(props) }, carriage, more,
    });
    const { moments: _, ...bearing } = carriage;
    return idlePlay({
      ...sharedOf(props),
      name: "umbrellaCycle",
      idle: { ...bearing, hold: on.hold },
      base: AutoMovieMotionHumanBase.stand<string>({}),
      besides: more,
    });
  }

  function shaken(props: IShake): IAutoMovieMotionHumanPlay {
    const { umbrella, hand, count, seconds } = props;
    return workPlay({
      ...sharedOf(props),
      name: "umbrellaCycle",
      decisive: "shaken",
      beats: [
        handledBeat(
          {
            name: "umbrella",
            prop: umbrella,
            hand,
            start: { type: "held" },
            back: seconds.back,
            stops: [
              {
                name: "shaken",
                seconds: seconds.lower,
                hold: seconds.shake,
                move: {
                  type: "strokes",
                  site: "grip",
                  count,
                  events: "flick",
                  from: handPlace(hand, UMBRELLA_PLACES.down),
                  to: handPlace(hand, UMBRELLA_PLACES.flicked),
                },
              },
            ],
          },
          "start",
          "end",
        ),
      ],
    });
  }

  function goal(
    prop: string,
    start: string,
    end: string,
    target: ReturnType<typeof tippedPlace>,
  ) {
    return {
      type: "goal",
      start,
      end,
      goal: {
        effector: { type: "held", prop, site: "grip" },
        target,
        align: "frame",
      },
    } as const;
  }

  const HUNCHED = {
    chest: [10, 0, 0],
    neck: [6, 0, 0],
    head: [8, 0, 0],
    leftShoulder: [6, 12, 0],
    rightShoulder: [6, 12, 0],
  } as const;
  const TREMOR = {
    chest: [1.5, 0, 0],
    leftShoulder: [0, 2, 0],
    rightShoulder: [0, 2, 0],
  } as const;
  const CHATTER = { jaw: [1, 0, 0] } as const;

  /** Palms before the breastbone, one against the other, and the far ends of a rub. */
  const PALMS = {
    near: {
      from: { region: "sternum" },
      out: 0.03,
      up: -0.2,
      ahead: 0.7,
      fingers: { x: 0, y: 0.7, z: 1 },
      palm: { x: -1, y: 0, z: 0 },
    },
    far: {
      from: { region: "sternum" },
      out: 0.03,
      up: -0.1,
      ahead: 0.85,
      fingers: { x: 0, y: 0.7, z: 1 },
      palm: { x: -1, y: 0, z: 0 },
    },
    mouth: {
      from: { region: "mouth" },
      out: 0.12,
      up: -0.12,
      ahead: 0.25,
      fingers: { x: -0.3, y: 1, z: 0.3 },
      palm: { x: -0.7, y: 0, z: -0.7 },
    },
  } as const satisfies Readonly<Record<string, IHandPlace>>;

  /**
   * Three ways of warming up. Give the first two a `hold` of about eight seconds, or of as
   * many eights as they have `rounds`, and the last one a route. The numbers are authored choices; a fit of 9 tremors in 0.75 to
   * 1.5 seconds shakes 6 to 12 times a second.
   */
  export const WARMING = {
    hugTorso: { variant: "hugTorso", ...AutoMovieMotionHumanIdle.COLD.freezing },

    /** The palms are rubbed, then cupped before the mouth for two breaths. */
    warmHands: {
      variant: "warmHands", settle: 0.5, release: 0.5, face: CARRIAGE_FACES.freezing, angles: HUNCHED,
      hands: [{ side: "left", fingers: "eased", at: PALMS.near }, { side: "right", fingers: "eased", at: PALMS.near }],
      habits: [
        {
          name: "rub", after: { minimum: 0.1, maximum: 0.2 }, rise: 0.15, hold: 1.4, fall: 0.15, strokes: 6,
          hands: [{ side: "left", at: PALMS.near, to: PALMS.far }, { side: "right", at: PALMS.far, to: PALMS.near }],
        },
        {
          name: "breathe", after: { minimum: 0.1, maximum: 0.2 }, rise: 0.4, hold: 2, fall: 0.4, face: GESTURE_FACES.blowing,
          hands: [{ side: "left", at: PALMS.mouth }, { side: "right", at: PALMS.mouth }],
          swings: [{ angles: { chest: [5, 0, 0] }, repeat: { count: 2 } }],
        },
        {
          name: "shiver", after: { minimum: 0.1, maximum: 0.4 }, rise: 0.15, hold: { minimum: 0.75, maximum: 1 }, fall: 0.15,
          swings: [{ angles: TREMOR, repeat: { count: 9 } }, { angles: CHATTER, repeat: { count: 9 } }],
        },
      ],
    },

    /** The arms crossed, two fits on the way. */
    hunchedWalk: {
      variant: "hunchedWalk",
      carriage: {
        settle: 0.5, release: 0.5, face: CARRIAGE_FACES.freezing, angles: HUNCHED,
        hands: [
          { side: "left", fingers: "eased", at: { type: "site", site: "upperArmRight" }, touch: true },
          { side: "right", fingers: "eased", at: { type: "site", site: "upperArmLeft" }, touch: true },
        ],
        moments: [
          { name: "shiver", after: 0.3, rise: 0.15, hold: 1, fall: 0.15, swings: [{ angles: TREMOR, repeat: { count: 9 } }] },
          { name: "shiverAgain", after: 0.6, rise: 0.15, hold: 0.8, fall: 0.15, swings: [{ angles: TREMOR, repeat: { count: 7 } }] },
        ],
      },
    },
  } as const satisfies {
    readonly [Variant in IWarm["variant"]]: Omit<Extract<IWarm, { variant: Variant }>, "hold" | "route">;
  };

  /** A shirt front flapped to let the heat out. */
  export interface IVentCollar extends handGesture.IGesture {
    /** The hand that takes the shirt. */
    side: AutoMovieHumanSide;

    /**
     * Where the shirt is taken, with +Y away from the chest, such as the site of its top
     * button; the breastbone when absent.
     */
    front?: IAutoMovieMotionFrameTarget;

    /**
     * Metres the fingers draw the shirt off the chest.
     *
     * @exclusiveMinimum 0
     */
    pullMetres: number;

    /** Degrees the head tips back. */
    chinDegrees: number;

    /** The pulls and the seconds of each. */
    repeat: IHandPhrase.IRepeat;
  }

  /**
   * Pinch the shirt front and flap it off the chest over and over, the chin up and the
   * breath let out through the lips.
   *
   * @param props The hand, the shirt, the pulls and the times, such as {@link HOT_COLLAR}.
   * @returns The play. The fingers are at the shirt at `stroke` and farthest out at
   *   `pulse1`, `pulse2` and so on. The cloth stays on the chest.
   *
   * @todo Waits for a soft thing that a hand carries by one of its own places between two
   *   instants. Then the front of the shirt goes with the fingers and falls back at the end.
   */
  export function ventCollar(props: IVentCollar): IAutoMovieMotionHumanPlay {
    const { side, front = {
      type: "site",
      site: "sternum",
    }, pullMetres, chinDegrees, repeat, body } = props;
    const off = (metres: number): IAutoMovieMotionFrameTarget => ({
      type: "offset",
      of: front,
      transform: {
        position: { x: 0, y: metres, z: 0 },
        rotation: { x: 1, y: 0, z: 0, w: 0 },
      },
    });
    return handGesture(
      "ventCollar",
      {
        ...props,
        body: {
          ...body,
          angles: { ...body?.angles, head: [-chinDegrees, 0, 0] },
        },
      },
      [
        {
          side,
          surface: "indexPad",
          fingers: PINCHING,
          at: off(0),
          to: off(pullMetres),
          events: "pulse",
        },
      ],
      repeat,
    );
  }

  /** Three quick pulls of somebody who is hot. The numbers are authored choices. */
  export const HOT_COLLAR = {
    pullMetres: 0.05,
    chinDegrees: 8,
    repeat: { count: 3, cycle: 0.35 },
    body: { face: GESTURE_FACES.blowing },
  } as const satisfies Omit<IVentCollar, "side">;

  /** A wind that somebody stands or walks against. */
  export interface IWind extends IAutoMovieMotionHumanTemplateParams {
    /** Degrees from the facing to where the wind comes from, positive to the left. */
    azimuth: number;

    /**
     * Newtons the steady wind pushes the body with. The compiler leans the body by what
     * they are to its weight.
     *
     * @exclusiveMinimum 0
     */
    newtons: number;

    /** Where to walk, or the seconds to stand. */
    on: { type: "walk"; route: carriedWalk.IRoute } | { type: "stand"; hold: number };

    /** The bearing: the head turned off the wind, the face and the hands; such as one of {@link WINDS}. */
    carriage: Omit<ICarriage, "moments">;

    /** A worn hat held down by its site; it is left alone when absent. */
    hat?: { prop: string; site: string; side: AutoMovieHumanSide };

    /** The hand that holds the coat shut, and where on the trunk it does; none when absent. */
    coat?: { side: AutoMovieHumanSide; region: AutoMovieHumanoidRegion };

    /** Gusts in order; the wind is steady when absent. */
    gusts?: readonly IGust[];

    /**
     * Metres a foot is lifted when a gust makes it step; give it with the first such gust.
     *
     * @minimum 0
     */
    lift?: number;
  }

  /** A gust that comes and goes. */
  export interface IGust {
    /** The instant it comes, unlike that of any other gust. It is there from `<name>Held` to `<name>Leave`. */
    name: string;

    /** Seconds after the bearing is reached, or after the gust before is over. */
    after: number;

    /** Seconds to rise, to blow and to fall. */
    rise: number;
    hold: number;
    fall: number;

    /**
     * Newtons on top of the steady wind.
     *
     * @exclusiveMinimum 0
     */
    newtons: number;

    /** Degrees the knees give, over feet that stay. */
    knees: number;

    /**
     * A foot set out as the gust comes, in shoulder half-widths out and ahead, by somebody
     * who stands; none when absent. A foot that is within `stay` metres of there already
     * stays where it is.
     */
    step?: { side: AutoMovieHumanSide; out: number; ahead: number; stay: number };
  }

  /**
   * Lean against the wind on the spot or on a walk, with the head turned off it, a hand
   * on the hat or the coat, and the knees giving to each gust.
   *
   * @param props The wind, the way, the bearing, the hands and the gusts.
   * @returns The play. The lean is there from `carried` to `carriedEnd`.
   */
  export function braceAgainstWind(props: IWind): IAutoMovieMotionHumanPlay {
    const { azimuth, newtons, on, hat, coat, gusts = [], lift, carriage: bearing } = props;
    const against = { type: "heading", azimuth } as const;
    const carriage: ICarriage = {
      ...bearing,
      hands: [
        ...bearing.hands ?? [],
        ...(hat === undefined ? [] : [{
          side: hat.side, at: { type: "site" as const, entity: hat.prop, site: hat.site }, touch: true as const, fingers: "eased" as const,
        }]),
        ...(coat === undefined ? [] : [{ side: coat.side, at: { type: "site" as const, site: coat.region }, touch: true as const, fingers: "fist" as const }]),
      ],
      moments: gusts.map(({ name, after, rise, hold, fall }) => ({ name, after, rise, hold, fall })),
    };
    const more: readonly Operand[] = [
      AutoMovieMotionHumanTrunk.lean<string>({
        start: "start", end: "end", rise: { start: "start", end: "carried" }, fall: { start: "carriedEnd", end: "end" },
        toward: against, angle: { type: "force", newtons, share: 1 }, share: "ankles",
      }),
      ...gusts.flatMap(({ name, newtons: more, knees }): readonly Operand[] => {
        const window = {
          start: name, end: `${name}End`, rise: { start: name, end: `${name}Held` }, fall: { start: `${name}Leave`, end: `${name}End` },
        };
        return [
          AutoMovieMotionHumanTrunk.lean<string>({
            ...window, toward: against, angle: { type: "force", newtons: more, share: 1 }, share: "hips",
          }),
          AutoMovieMotionHumanTrunk.crouch<string>({ ...window, depth: { type: "knee", degrees: knees }, pitch: 0 }),
        ];
      }),
    ];
    if (on.type === "walk") return carriedWalk({
      name: "braceAgainstWind", route: { ...on.route, ...sharedOf(props) }, carriage, more,
    });
    const { moments: _, ...idle } = carriage;
    return idlePlay({
      ...sharedOf(props),
      name: "braceAgainstWind",
      idle: {
        ...idle,
        hold: on.hold,
        habits: gusts.map(({ name, after, rise, hold, fall }) => ({
          name,
          after: { minimum: after, maximum: after },
          rise,
          hold,
          fall,
        })),
      },
      base: AutoMovieMotionHumanBase.footwork<string>({
        start: "start",
        end: "end",
        steps: gusts.flatMap(({ name, step }) =>
          step === undefined
            ? []
            : [
                {
                  side: step.side,
                  leave: name,
                  time: `${name}Held`,
                  point: "sole" as const,
                  kept: true,
                  target: besideSole(step.side, step.out, step.ahead),
                  stay: step.stay,
                },
              ],
        ),
        ...(lift === undefined ? {} : { lift }),
      }),
      besides: more,
    });
  }

  /** Bearings in the wind. The numbers are authored choices. */
  export const WINDS = {
    /** From ahead and the left: the chin down, the cheek to the right. */
    head: {
      settle: 0.6, release: 0.6, face: GESTURE_FACES.wincing,
      angles: { neck: [8, 0, -10], head: [8, 0, -16], leftShoulder: [6, 9, 0], rightShoulder: [6, 9, 0] },
    },

    /** From the side: the shoulder up against it. */
    side: {
      settle: 0.6, release: 0.6, face: GESTURE_FACES.squinting,
      angles: { neck: [4, 0, -8], head: [4, 0, -14], leftShoulder: [4, 14, 0], rightShoulder: [4, 6, 0] },
    },
  } as const satisfies Readonly<Record<string, IWind["carriage"]>>;

  function sharedOf(
    { manner }: IAutoMovieMotionHumanTemplateParams
  ): IAutoMovieMotionHumanTemplateParams {
    return manner === undefined ? {} : { manner };
  }
}
