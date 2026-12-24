import type {
  AutoMovieQuadrupedGait,
  AutoMovieQuadrupedLimb,
  IAutoMovieGaitTable,
} from "@automovie/interface";

import { AutoMovieMotionQuadrupedGait } from "./AutoMovieMotionQuadrupedGait";

/** Observed timing tables and Hildebrand footfalls for horse gaits. */
export namespace AutoMovieMotionEquineGait {
  export type Gait = "walk" | "trot" | "canter" | "gallop";

  /**
   * Robilliard, Pfau and Wilson (2007), J Exp Biol 210:187, Table 2.
   * Speeds in m/s and durations in seconds. Use the first fore and hind
   * columns consistently. A breed or another gait needs its own evidence.
   */
  export const WALK: readonly IAutoMovieGaitTable.IRow[] = [
    {
      speed: 1,
      stride: 1.121,
      deviation: 0.12,
      stance: 0.733,
      hindStance: 0.763,
    },
    {
      speed: 1.5,
      stride: 0.904,
      deviation: 0.079,
      stance: 0.54,
      hindStance: 0.563,
    },
    {
      speed: 2,
      stride: 0.887,
      deviation: 0.077,
      stance: 0.526,
      hindStance: 0.532,
    },
    {
      speed: 2.5,
      stride: 0.714,
      deviation: 0.113,
      stance: 0.384,
      hindStance: 0.39,
    },
    {
      speed: 3,
      stride: 0.654,
      deviation: 0.106,
      stance: 0.307,
      hindStance: 0.336,
    },
  ];

  /**
   * Horse trot rows from Robilliard, Pfau and Wilson (2007), J Exp Biol
   * 210:187, Table 2. Speeds in m/s and durations in seconds.
   */
  export const TROT: readonly IAutoMovieGaitTable.IRow[] = [
    { speed: 2.0, stride: 0.649, deviation: 0.046, stance: 0.302 },
    { speed: 2.5, stride: 0.651, deviation: 0.043, stance: 0.328 },
    { speed: 3.0, stride: 0.637, deviation: 0.057, stance: 0.327 },
    { speed: 3.5, stride: 0.6, deviation: 0.039, stance: 0.259 },
    { speed: 4.0, stride: 0.569, deviation: 0.036, stance: 0.223 },
    { speed: 4.5, stride: 0.542, deviation: 0.036, stance: 0.206 },
    { speed: 5.0, stride: 0.511, deviation: 0.036, stance: 0.2 },
    { speed: 5.5, stride: 0.516, deviation: 0.039, stance: 0.18 },
    { speed: 6.0, stride: 0.5, deviation: 0.028, stance: 0.173 },
    { speed: 6.5, stride: 0.482, deviation: 0.013, stance: 0.158 },
  ];

  /**
   * Horse left-lead canter rows from Robilliard, Pfau and Wilson (2007),
   * J Exp Biol 210:187, Table 3. Speeds in m/s and durations in seconds.
   */
  export const CANTER: readonly IAutoMovieGaitTable.IRow[] = [
    { speed: 4.0, stride: 0.454, deviation: 0, stance: 0.167 },
    { speed: 5.0, stride: 0.496, deviation: 0.024, stance: 0.172 },
    { speed: 8.0, stride: 0.431, deviation: 0.008, stance: 0.132 },
    { speed: 8.5, stride: 0.417, deviation: 0.021, stance: 0.127 },
  ];

  /**
   * Horse left-lead transverse gallop rows from Robilliard, Pfau and Wilson
   * (2007), J Exp Biol 210:187, Table 3. Speeds in m/s and durations in seconds.
   */
  export const GALLOP: readonly IAutoMovieGaitTable.IRow[] = [
    { speed: 5.0, stride: 0.472, deviation: 0.021, stance: 0.176 },
    { speed: 8.0, stride: 0.393, deviation: 0.012, stance: 0.136 },
  ];

  /**
   * Shares of a gallop stride between the two feet of each pair, trailing foot to
   * leading foot (Robilliard, Pfau and Wilson 2007, Table 4).
   *
   * The table gives no share between the pairs, so {@link gaits} takes it.
   */
  export const GALLOP_PAIRS: Readonly<Record<"fore" | "hind", number>> = {
    fore: 0.78,
    hind: 0.29,
  };

  /**
   * Left-lead Hildebrand touchdown phases (share of stride from leftFore),
   * using Robilliard, Pfau and Wilson (2007), J Exp Biol 210:187, Table 4:
   * - `walk`: 0.50 fore/hind pair ratios with an even quarter-stride lag.
   * - `trot`: diagonal pairs landing together.
   * - `canter`: fore ratio 0.73, hind ratio 0.32, with leftHind landing beside rightFore.
   */
  export const PHASES: Readonly<
    Record<Exclude<Gait, "gallop">, Readonly<Record<AutoMovieQuadrupedLimb, number>>>
  > = {
    walk: { leftFore: 0, rightFore: 0.5, leftHind: 0.75, rightHind: 0.25 },
    trot: { leftFore: 0, rightFore: 0.5, leftHind: 0.5, rightHind: 0 },
    canter: {
      leftFore: 0,
      rightFore: 0.73,
      leftHind: 0.73,
      rightHind: 0.73 - 0.32,
    },
  };

  /**
   * Measured warmblood height, vertical range, head nod and limb excursions:
   * - `warmbloodWithers`: 1.655 m (Rhodin et al. 2022, Animals 12:3053, Sec 2.1).
   * - `walkBob` / `trotBob`: 33.4 mm / 92.2 mm over `warmbloodWithers` (Tables 2 & 3).
   * - `walkNod` / `trotNod` / `canterNod`: Dunbar et al. 2008, J Exp Biol 211:3889, Table 1.
   * - `walkFold` / `trotFold`: Back, Schamhardt and Barneveld 1996, Vet Q 18:79, Tables 1 & 2.
   * - `trotLift`: 13.8 cm fore, 10.8 cm hind (Brown et al. 2015, PMID 24593249) over 1.423 m
   *   (Clayton, Stubbs and Lavagnino 2015, Equine Vet J 47:113).
   */
  export const MEASURED = {
    warmbloodWithers: 1.655,
    walkBob: 0.0334 / 1.655,
    trotBob: 0.0922 / 1.655,
    walkNod: { range: 9, timing: "support" } as const,
    trotNod: { range: 5, timing: "bob" } as const,
    canterNod: { range: 10, timing: "lead" } as const,
    walkFold: { fore: 68.7, hind: 35.6 } as const,
    trotFold: { fore: 90.8, hind: 55.4 } as const,
    trotLift: { fore: 0.138 / 1.423, hind: 0.108 / 1.423 } as const,
  } as const;

  export type IGaitPose = Pick<
    IAutoMovieGaitTable.IGait<AutoMovieQuadrupedLimb>,
    "bob" | "nod" | "fold" | "lift"
  >;

  export interface IGaits {
    reference: number;
    follow: AutoMovieMotionQuadrupedGait.ITable["follow"];
    hysteresis: number;
    scaling?: AutoMovieMotionQuadrupedGait.ITable["scaling"];
    pose: Readonly<Record<Gait, IGaitPose>>;

    /**
     * Share of a gallop stride from the leading fore's touchdown to the trailing
     * hind's: that fore's duty factor and the gathered suspension after it.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 1
     */
    gallopHind: number;

    changes: Readonly<Record<Exclude<Gait, "walk">, IAutoMovieGaitTable.IChange>>;
  }

  /** Build a multi-gait walk/trot/canter/gallop table from the measured rows and authored poses. */
  export function gaits(props: IGaits): AutoMovieMotionQuadrupedGait.ITable {
    const { reference, follow, hysteresis, scaling, pose, gallopHind, changes } = props;
    const order: readonly AutoMovieQuadrupedGait[] = [
      "walk",
      "trot",
      "canter",
      "gallop",
    ];
    return {
      limbs: AutoMovieMotionQuadrupedGait.LIMBS,
      order,
      gaits: {
        walk: { rows: WALK, phases: PHASES.walk, ...pose.walk },
        trot: {
          rows: TROT,
          phases: PHASES.trot,
          ...pose.trot,
          change: changes.trot,
        },
        canter: {
          rows: CANTER,
          phases: PHASES.canter,
          ...pose.canter,
          change: changes.canter,
        },
        gallop: {
          rows: GALLOP,
          phases: {
            leftFore: 0,
            rightFore: GALLOP_PAIRS.fore,
            rightHind: gallopHind,
            leftHind: gallopHind + GALLOP_PAIRS.hind,
          },
          ...pose.gallop,
          change: changes.gallop,
        },
      },
      reference,
      ...(scaling === undefined ? {} : { scaling }),
      follow,
      hysteresis,
    };
  }
}
