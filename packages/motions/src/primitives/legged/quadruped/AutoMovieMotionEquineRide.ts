import type {
  AutoMovieQuadrupedLimb,
  IAutoMovieMotionEquine,
  IAutoMovieMotionLeggedBreath,
  IAutoMovieMotionLeggedFigure,
  IAutoMovieMotionLeggedLameness,
  IAutoMovieMotionLeggedPull,
  IAutoMovieMotionMovementDrawn,
  IAutoMovieMotionMovementGait,
} from "@automovie/interface";

/**
 * What a horse does in its gaits: the `figures` and the `breath` of its legged
 * movement, the `pull` it leans into, the `lameness` it shows, and the movements
 * of a foal at heel, of a horse cutting a cow, of a team and of the plough it
 * draws.
 *
 * A rein-back is a leg driven in reverse. A horse on the lunge follows turn legs
 * with `lean` and turns in by `AutoMovieMotionEquine.spin`. A horse drawing a
 * cart is `AutoMovieMotionAnimalDraft.prepare`. Amplitudes without a citation
 * are authored.
 */
export namespace AutoMovieMotionEquineRide {
  /**
   * Leg-yield or half-pass: travel sideways and forward on two tracks, the far
   * legs crossing in front of the near ones.
   *
   * Along the wall a leg-yield takes about 35 degrees (USEF Dressage Rules 2023,
   * DR111.2.b and DR112).
   */
  export function twoTrack(
    props: IAutoMovieMotionEquine.ITwoTrack,
  ): IAutoMovieMotionLeggedFigure.IFacing {
    const { toward, angle, ...window } = props;
    return {
      type: "facing",
      ...window,
      heading: toward === "left" ? -angle : angle,
    };
  }

  /**
   * Shoulder-in: the forehand brought in until the inside hind hoof steps in the
   * outside fore's track (DR111). The side is the one the horse moves toward,
   * away from the bend.
   */
  export function shoulderIn(
    props: IAutoMovieMotionEquine.ISidedFigure,
  ): IAutoMovieMotionLeggedFigure.IFacing {
    const { side, ...window } = props;
    return {
      type: "facing",
      ...window,
      heading: {
        effector: side === "left" ? "rightHind" : "leftHind",
        behind: `${side}Fore`,
      },
    };
  }

  /**
   * Pirouette: on a turn leg about as wide as the horse is long, the forehand
   * moves round the haunches and the inside hind hoof is the pivot (DR111). The
   * side is the one it turns to.
   *
   * @todo Waits for a stride figure on a turning course. Then the hoof keeps its
   *   place on the ground; today the figure plays on a straight course only,
   *   where the hoof keeps its place under the body.
   */
  export function pirouette(
    props: IAutoMovieMotionEquine.ISidedFigure,
  ): IAutoMovieMotionLeggedFigure.IFacing {
    const { side, ...window } = props;
    return { type: "facing", ...window, heading: { pivot: `${side}Hind` } };
  }

  /** The posture of a horse in the flight of its leap. */
  export interface IJumpForm extends Pick<
    IAutoMovieMotionLeggedFigure.ILeap,
    "shortening" | "pitchRate"
  > {
    /**
     * Degrees each carpus folds at the height of the flight.
     *
     * @todo Waits for a clearance of the hooves over the obstacle in the leap.
     *   Then the forelegs fold as far as the rail asks and this angle goes.
     */
    carpus: number;
  }

  /**
   * The form measured over competition fences.
   *
   * The carpus folds to the mean of the trailing and the leading forelimb's
   * maxima, 128.3 and 130.7 degrees, and the hind legs shorten by 0.4 m at
   * 1.553 m of height (St George et al. 2021, doi:10.3390/ani11020414, Table 1).
   * The trunk turns nose down at 110.38 degrees a second (Clayton et al. 2021,
   * doi:10.1016/j.jevs.2021.103698, Table 1).
   */
  export const JUMP_FORM: IJumpForm = {
    carpus: (128.3 + 130.7) / 2,
    shortening: 0.4 / 1.553,
    pitchRate: 110.38,
  };

  /**
   * Jump an obstacle out of the canter.
   *
   * At a walk the fore hooves meet the obstacle before the flight begins, so the
   * course must bring the speed.
   *
   * The longest flight measured over Olympic fences is 0.73 s (Clayton et al.
   * 2021, doi:10.1016/j.jevs.2021.103698, Table 1). The FEI Jumping Rules admit
   * 1.70 m of height, 2 m of spread and 4 m of water.
   */
  export function jump(
    props: IAutoMovieMotionEquine.IJump & IJumpForm &
      Pick<IAutoMovieMotionLeggedFigure.ILeap, "gather" | "landing">,
  ): IAutoMovieMotionLeggedFigure.ILeap {
    const { carpus, ...leap } = props;
    return {
      type: "leap",
      ...leap,
      turns: {
        // The cannon stands straight down and turns about the animal's right.
        leftForeCannon: [-carpus, 0, 0],
        rightForeCannon: [-carpus, 0, 0],
      },
    };
  }

  /**
   * Spanish walk: each foreleg swung forward from the shoulder in one line by
   * the stated turn, the walk's footfalls kept.
   *
   * @todo Waits for a carried swing that turns each link about its own joint's
   *   bending axis. Then the elbow opens with the swing; today it closes.
   */
  export function spanishWalk(
    props: IAutoMovieMotionLeggedFigure.IWindow & { turn: number },
  ): IAutoMovieMotionLeggedFigure.ISwing {
    return {
      type: "swing",
      ...props,
      effectors: ["leftFore", "rightFore"],
      straight: true,
    };
  }

  /**
   * Slide on the chosen hooves while the others go on stepping.
   *
   * One hoof that loses its hold, or both fores on a wet bank, slide by it.
   * {@link slideStop} and {@link bankSlide} are its cases of the two hinds.
   */
  export function slide(
    props: Omit<IAutoMovieMotionLeggedFigure.ISlide, "type">,
  ): IAutoMovieMotionLeggedFigure.ISlide {
    return { type: "slide", ...props };
  }

  /** Sliding stop: both hind hooves slide under the body to the halt. */
  export function slideStop(
    props: IAutoMovieMotionEquine.ISlideStop,
  ): IAutoMovieMotionLeggedFigure.ISlide {
    return slide({ ...props, effectors: ["leftHind", "rightHind"] });
  }

  /**
   * Slide down a bank too steep for the hooves to hold: sat back on the hind
   * hooves, which slide under the body with folded hocks while the fores step to
   * steer.
   *
   * @todo Waits for a stride figure that lowers a pitched trunk until its hooves
   *   reach the ground. Then every pitch of the range plays; today a pitch that
   *   carries the shoulders beyond the forelegs is refused.
   */
  export function bankSlide(
    props: IAutoMovieMotionLeggedFigure.IWindow & Pick<IAutoMovieMotionLeggedFigure.ISlide,
      "advance" | "fold" | "pitch" | "lift">,
  ): IAutoMovieMotionLeggedFigure.ISlide {
    return slide({ ...props, effectors: ["leftHind", "rightHind"] });
  }

  /**
   * Scramble up a bank too steep to walk in bounds: the fores reach up the face
   * together, then the hinds land under the body.
   */
  export function scramble(
    props: IAutoMovieMotionEquine.IScramble & Pick<IAutoMovieMotionLeggedFigure.IBound, "lifts" | "fold">,
  ): IAutoMovieMotionLeggedFigure.IBound {
    const { bound, ...window } = props;
    return {
      type: "bound",
      ...window,
      length: bound,
    };
  }

  /**
   * Four angles along one limb, from the shoulder or hip to the fetlock.
   *
   * The first is the upper bone's slope from straight down toward the front. The
   * others are the angles between two bones, measured in front of the elbow and
   * the hock and behind the carpus, the stifle and the fetlock.
   */
  export type IAngles = Omit<IAutoMovieMotionLeggedFigure.IStrokeJoint, "link" | "angle">;
  export type IStroke = readonly [IAngles, IAngles, IAngles, IAngles];

  /** The phase of each leg's stroke, a share of the cycle from 0 up to 1. */
  export type IStrokePhases = Readonly<Record<AutoMovieQuadrupedLimb, number>>;

  /**
   * Swim by strokes of the four legs, each at its own phase of the cycle.
   *
   * A horse that swims as it trots gives the two legs of a diagonal one phase and
   * the diagonals half a cycle apart. The author supplies both joint cycles.
   *
   * @todo Waits for a hoof's path in the trunk's frame, repeated with a phase.
   *   Then a stroke is the way of the hoof and the joint cycles go.
   */
  export function swim(
    props: IAutoMovieMotionEquine.ISwim & { fore: IStroke; hind: IStroke; phases: IStrokePhases },
  ): IAutoMovieMotionLeggedFigure.ISwim {
    const { neck, fore, hind, phases, ...window } = props;
    return {
      type: "swim",
      ...window,
      strokes: [
        stroke("leftFore", phases.leftFore, fore),
        stroke("rightHind", phases.rightHind, hind),
        stroke("rightFore", phases.rightFore, fore),
        stroke("leftHind", phases.leftHind, hind),
      ],
      turns: { neck: [-neck, 0, 0] },
    };
  }

  /**
   * Couple canter and gallop breathing to left fore contact (Lafortuna et al. 1996).
   *
   * @todo Waits for a coupled breath that fills and empties once a stride. Then this
   *   declaration plays as it stands; today the compiler spreads one breath over
   *   sixty strides.
   */
  export function breathe(
    props: Pick<IAutoMovieMotionLeggedBreath, "rest" | "flare" | "efforts"> & { depth: number },
  ): IAutoMovieMotionLeggedBreath {
    const { depth, ...breath } = props;
    return {
      ...breath,
      ribcage: "trunk",
      nostrils: ["leftNostril", "rightNostril"],
      coupled: { gaits: ["canter", "gallop"], effector: "leftFore", depth },
    };
  }

  /** Follow at the mare's flank in the foal's own gaits. */
  export function follow(
    props: Omit<IAutoMovieMotionMovementGait, "type" | "trajectory"> &
      Pick<IAutoMovieMotionEquine.IFollow, "mare" | "side" | "out" | "back">,
  ): IAutoMovieMotionMovementGait {
    const { mare, side, out, back, ...foal } = props;
    return {
      ...foal,
      type: "legged",
      trajectory: {
        type: "beside",
        leader: mare,
        offset: { x: side === "left" ? out : -out, z: -back },
      },
    };
  }

  /**
   * Cut a cow: stay between it and the herd and answer every start, stop and
   * turn of it.
   *
   * The horse stops and turns on its haunches toward the cow, head and shoulders
   * first as elite horses worked a mechanical flag; average ones moved the
   * forelegs first ("Making Sense of Movement", Ariel Dynamics). Elite horses
   * also answered the flag's start and stop faster (Clayton 1989, Am J Vet Res
   * 50:1418-1422). No opened source gives the seconds, so the caller states them.
   *
   * @todo Waits for an aim shared over a chain that hands on what one joint's
   *   range cannot take. Then the head faces the cow and not half way to it.
   *   It waits as well for a companion of a leader that turns, whose `reversal` the
   *   compiler reads. Then the horse turns on its haunches; today such a course is
   *   refused.
   */
  export function cut(
    props: Omit<IAutoMovieMotionMovementGait, "type" | "trajectory" | "attention"> &
      Pick<IAutoMovieMotionEquine.ICut, "cow" | "offset" | "delay" | "watch">,
  ): IAutoMovieMotionMovementGait {
    const { cow, offset, delay, watch, ...horse } = props;
    return {
      ...horse,
      type: "legged",
      trajectory: {
        type: "beside",
        leader: cow,
        offset,
        frame: "world",
        delay,
        reversal: {
          about: ["leftHind", "rightHind"],
          leads: ["head", "neck", "trunk"],
        },
      },
      attention: [{ ...watch, links: ["neck", "head"] }],
    };
  }

  /**
   * Lean into the collar: the horse pushes the load by its weight, its centre of
   * gravity brought forward by the slope of the planted legs and by lowering the
   * head and neck (Hayes, "Points of the Horse", ch. IX, "Mechanism of
   * Draught"). At a steady walk the lean is small: the fore feet still give up
   * load to the hind feet as the pull grows (Ortiz-Laurel and Cowell 2007, CIGR
   * Ejournal IX, PM 07 001). The measured pulls end at 18 % of the body's weight,
   * so a load broken loose and a pulling contest are not covered.
   *
   * The trot keeps its pattern under a pull of 34 kg (Johnston et al. 1999,
   * Equine Vet J Suppl 30:249-253). A horse keeps up a draught of 12 to 14 % of
   * its weight, rising about 20 degrees to a breastband (Inns, FAO World Animal
   * Review, W0613T).
   */
  export function draw(
    props: Omit<IAutoMovieMotionLeggedPull, "links">,
  ): IAutoMovieMotionLeggedPull {
    return { ...props, links: ["neck", "head"] };
  }

  /**
   * Metres the withers' asymmetry changes with each metre of the pelvis's, in
   * trotting horses with a lame hind limb (Rhodin et al. 2018, Equine Vet J
   * 50:818, https://pmc.ncbi.nlm.nih.gov/articles/PMC6175082/).
   */
  export const WITHERS_COMPENSATION: number = -0.55;

  /**
   * Limp at the walk or trot, sparing one limb: the `lameness` of its legged
   * movement.
   *
   * Subtle lameness stands at the thresholds of a clinical examination, 6 mm of
   * difference between the head's two lowest points and 3 mm between the
   * pelvis's. Supply the observed excursion in metres, the withers' answer to
   * the pelvis and any compensating nod of the head.
   */
  export function lame(
    props: Pick<IAutoMovieMotionLeggedLameness, "limb" | "withers"> & {
      excursion: number;
      nod?: number;
    },
  ): IAutoMovieMotionLeggedLameness {
    const { limb, excursion, nod, withers } = props;
    const fore: boolean = limb === "leftFore" || limb === "rightFore";
    return {
      limb,
      head: fore ? excursion : (nod ?? 0),
      pelvis: fore ? 0 : excursion,
      withers,
    };
  }

  /**
   * Draw a walking plough, its furrows cut and its headlands crossed with the
   * share out of the ground.
   *
   * The share cuts from the furrow's start and the plough levels out over the
   * furrow's `entry`, a couple of feet. At the end the ploughman presses the handles down and it
   * comes out (Castle, "Learning to Plough", Small Farmer's Journal 43-1). It is
   * then laid over to the right and rides on the share and the right handle
   * through the turn (Rice, "How to Plow with Draft Horses", Rural Heritage).
   *
   * A match asks its horse class for at least 0.13 m of depth (Newbury and
   * District Agricultural Society, ploughing match schedule 2025, rule 6e), and
   * Castle calls 0.064 to 0.076 m shallow.
   */
  export function plough(
    props: IAutoMovieMotionEquine.IPlough,
  ): IAutoMovieMotionMovementDrawn {
    const { furrows, ...drawn } = props;
    return {
      type: "drawn",
      ...drawn,
      coupling: "coupling",
      rests: ["share", "rightHandle"],
      works: furrows.map((furrow) => ({
        ...furrow,
        site: "share",
      })),
    };
  }

  /**
   * Put a team to the pole, each horse in its own gait at its own place.
   *
   * {@link PLACES} holds the places of the common hitches; any other team states
   * its own.
   *
   * The vehicle follows the pole (`AutoMovieMotionVehicle`). Wheelers stand next
   * to it and brake it through the pole and the breeching. Leaders draw by their
   * traces only.
   *
   * @returns One movement a horse, in the order given.
   */
  export function team(
    props: ITeam,
  ): IAutoMovieMotionMovementGait[] {
    return props.horses.map((hitched: IHorse): IAutoMovieMotionMovementGait => {
      const { ahead, place: { spacings, ranks }, ...horse } = hitched;
      return {
        ...horse,
        type: "legged",
        trajectory: {
          type: "hitched",
          leader: props.pole,
          spacings,
          ranks,
          spacing: props.spacing,
          length: props.length,
          ahead,
        },
      };
    });
  }

  /** A horse's place in the team. */
  export interface IPlace {
    /** Spacings to the left of the pole, negative to its right. */
    spacings: number;

    /** Ranks ahead of the wheelers, 0 for a wheeler. */
    ranks: number;
  }

  /** One horse of a team: its gait, its place and its root's lead on its rank. */
  export type IHorse = Omit<IAutoMovieMotionMovementGait, "type" | "trajectory"> & {
    place: IPlace;

    /** Metres its root stands before its rank's line. */
    ahead: number;
  };

  /** A pole and the horses put to it. */
  export type ITeam = Omit<IAutoMovieMotionEquine.ITeam, "horses" | "hitch"> & {
    horses: readonly IHorse[];
  };

  function stroke(
    limb: AutoMovieQuadrupedLimb,
    phase: number,
    angles: IStroke,
  ): IAutoMovieMotionLeggedFigure.IStroke {
    const fore: boolean = limb === "leftFore" || limb === "rightFore";
    return {
      phase,
      joints: [
        {
          ...angles[0],
          link: limb + (fore ? "Humerus" : "Femur"),
          angle: "slope",
        },
        {
          ...angles[1],
          link: limb + (fore ? "Radius" : "Tibia"),
          angle: "included",
        },
        fore
          ? { ...behind(angles[2]), link: limb + "Cannon", angle: "slope" }
          : { ...angles[2], link: limb + "Cannon", angle: "included" },
        { ...behind(angles[3]), link: limb + "Pastern", angle: "slope" },
      ],
    };
  }

  /**
   * An angle measured behind a joint, as the slope of its lower bone.
   *
   * A slope is read with the bone above at rest. That bone stands straight down
   * above the carpus and above each fetlock in every horse, so an angle of 180
   * degrees leaves the lower one in its line at a slope of 0.
   */
  function behind(angles: IAngles): IAngles {
    return {
      ...angles,
      flexion: angles.flexion - 180,
      extension: angles.extension - 180,
    };
  }

  /** Places of the common hitches, the left wheeler first and then rank by rank. */
  export const PLACES = {
    pair: [
      { spacings: 0.5, ranks: 0 },
      { spacings: -0.5, ranks: 0 },
    ],
    tandem: [
      { spacings: 0, ranks: 0 },
      { spacings: 0, ranks: 1 },
    ],
    fourInHand: [
      { spacings: 0.5, ranks: 0 },
      { spacings: -0.5, ranks: 0 },
      { spacings: 0.5, ranks: 1 },
      { spacings: -0.5, ranks: 1 },
    ],
    quadriga: [
      { spacings: 0.5, ranks: 0 },
      { spacings: -0.5, ranks: 0 },
      { spacings: 1.5, ranks: 0 },
      { spacings: -1.5, ranks: 0 },
    ],
    sixUp: [
      { spacings: 0.5, ranks: 0 },
      { spacings: -0.5, ranks: 0 },
      { spacings: 0.5, ranks: 1 },
      { spacings: -0.5, ranks: 1 },
      { spacings: 0.5, ranks: 2 },
      { spacings: -0.5, ranks: 2 },
    ],
  } as const satisfies Record<IAutoMovieMotionEquine.ITeam["hitch"], readonly IPlace[]>;

}
