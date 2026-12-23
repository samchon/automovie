import type {
  AutoMovieQuadrupedGait,
  AutoMovieQuadrupedLimb,
  IAutoMovieGaitTable,
} from "@automovie/interface";

/** Four-limb tables, with timing evidence separate from the authored pose. */
export namespace AutoMovieMotionQuadrupedGait {
  export type ITable = IAutoMovieGaitTable<AutoMovieQuadrupedGait, AutoMovieQuadrupedLimb>;

  /** Limb identities in phase order relative to the left forefoot. */
  export const LIMBS: ITable["limbs"] = [
    { effector: "leftFore", pair: "fore", side: "left" },
    { effector: "rightFore", pair: "fore", side: "right" },
    { effector: "leftHind", pair: "hind", side: "left" },
    { effector: "rightHind", pair: "hind", side: "right" },
  ];

  /** Measurements in metres per second and seconds. Zero spread fixes the clock. */
  export const WALK: Readonly<Record<
    "dog" | "cat" | "camel" | "ox",
    readonly IAutoMovieGaitTable.IRow[]
  >> = {
    // Light et al. (2010), doi:10.2460/ajvr.71.9.997. Labradors walking at
    // 0.6 to 0.9 m/s, pooled into one mean, which stands at the middle of that
    // band. Left fore stride and both pairs' stance times. One mean cannot say
    // how the stride changes with speed.
    dog: [{ speed: 0.75, stride: 1.11, deviation: 0.13, stance: 0.62, hindStance: 0.56 }],
    // Verdugo et al. (2013), doi:10.1186/1746-6148-9-129, Table 3, males.
    cat: [{ speed: 0.63, stride: 0.8, deviation: 0.09, stance: 0.48, hindStance: 0.46 }],
    // Catavitello et al. (2018), doi:10.7554/eLife.38190.009.
    // Table 1 speeds and Figure 2 supplement 2, C (stance %) and D (stride).
    // These samples give one mean clock per species, without a tempo spread.
    // Camelusbactrianus, two Bactrian camels.
    camel: [{
      speed: 1.08, stride: 1.7333333333333336, deviation: 0,
      stance: 1.7333333333333336 * 0.7194109095774127,
      hindStance: 1.7333333333333336 * 0.66768111169193,
    }],
    // Bostaurus, two oxen.
    ox: [{
      speed: 0.71, stride: 1.3083333333333333, deviation: 0,
      stance: 1.3083333333333333 * 0.7410615271441992,
      hindStance: 1.3083333333333333 * 0.6880389797326112,
    }],
  };

  /** Specify the gait shape and phasing independently of the measured clock. */
  export interface IWalk extends Omit<IAutoMovieGaitTable.IGait<AutoMovieQuadrupedLimb>, "change"> {
    /** Metres at the withers of the animal whose clock the rows are. */
    reference: number;
    follow: ITable["follow"];

    /**
     * How an animal of another height reads the rows: `froude` scales speeds and
     * times by the square root of the height's ratio to `reference`, so a small
     * dog steps quicker than a large one; `absolute` keeps them.
     */
    scaling: "absolute" | "froude";
  }

  /**
   * Stage a diagonal trot at the observed American Akita speed.
   *
   * Choi et al. (2021), doi:10.3390/s21196366, Table 1 reports 0.23 s
   * fore support followed by 0.34 s swing and 0.21 s hind support.
   * The synchronized diagonals are a staging choice. The one measured speed gives
   * no change of the stride with speed. The caller supplies the excursions, the
   * reference height and how a dog of another height reads the clock.
   */
  export function dogTrot(props: Omit<IWalk, "phases" | "rows">): ITable {
    const { reference, follow, scaling, ...pose } = props;
    return {
      limbs: LIMBS,
      order: ["trot"],
      gaits: {
        trot: {
          ...pose,
          phases: { leftFore: 0, rightFore: 0.5, leftHind: 0.5, rightHind: 0 },
          rows: [{
            speed: 2.69,
            stride: 0.57,
            stance: 0.23,
            hindStance: 0.21,
            deviation: 0,
          }],
        },
      },
      reference,
      ...(scaling === "absolute" ? { scaling } : {}),
      follow,
      hysteresis: 0,
    };
  }

  /** One walk without automatic gait changes or inferred species data. */
  export function walk(props: IWalk): ITable {
    const { reference, follow, scaling, ...walk } = props;
    return {
      limbs: LIMBS,
      order: ["walk"],
      gaits: { walk },
      reference,
      ...(scaling === "absolute" ? { scaling } : {}),
      follow,
      hysteresis: 0,
    };
  }
}
