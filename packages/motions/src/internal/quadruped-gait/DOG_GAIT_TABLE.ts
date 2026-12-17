import type {
  AutoMovieQuadrupedGait,
  AutoMovieQuadrupedLimb,
  IAutoMovieGaitTable,
} from "@automovie/interface";

import { EQUINE_GAIT_FOLLOW } from "./EQUINE_GAIT_FOLLOW";
import { EQUINE_GAIT_TABLE } from "./EQUINE_GAIT_TABLE";
import { QUADRUPED_GAIT_LIMBS } from "./QUADRUPED_GAIT_LIMBS";

/**
 * A dog's walk, trot and gallop.
 *
 * - **Walk clock**: Light et al. 2010, AJVR 71:997,
 *   doi:10.2460/ajvr.71.9.997, 56 healthy Labradors at 0.6 to 0.9 m/s. Stride
 *   1.11 ± 0.13 s, left fore stance 0.62 s, hind stance 0.56 s. Both rows
 *   express that one pooled interval. No height was reported, so speeds and
 *   times stay absolute.
 * - **Walk phases**: Griffin, Main and Farley 2004, JEB 207:3545,
 *   doi:10.1242/jeb.01177, fore contact 15% of a cycle after the hind contact on
 *   the same side.
 * - **Trot and gallop clocks**: Choi et al. 2021, Sensors 21:6366,
 *   doi:10.3390/s21196366, Table 1, one American Akita. Trot at 2.69 m/s: fore
 *   support and swing 0.23 and 0.34 s, hind support 0.21 s. Gallop at
 *   4.34 m/s: 0.14 and 0.31 s, 0.16 s. The strides are the sums of the fore
 *   cycles. No spread was reported, so 0 is authored.
 * - **Trot phases**: synchronized diagonals, as in Catavitello et al. 2015,
 *   PLOS ONE 10:e0133936.
 * - **Gallop phases**: Choi's desired transverse reference for a robot, with its
 *   right lead mirrored to the left.
 *
 * The changes sit at the first measured speed of the faster gait, which is
 * authored. The fold, lift, bob and follow are the horse's, and the zero nod
 * states no head motion rather than a measurement.
 */
export const DOG_GAIT_TABLE: IAutoMovieGaitTable<
  AutoMovieQuadrupedGait,
  AutoMovieQuadrupedLimb
> = {
  limbs: QUADRUPED_GAIT_LIMBS,
  order: ["walk", "trot", "gallop"],
  gaits: {
    walk: {
      ...EQUINE_GAIT_TABLE.gaits.walk!,
      nod: { range: 0, timing: "support" },
      phases: {
        leftFore: 0,
        rightFore: 0.5,
        leftHind: 0.85,
        rightHind: 0.35,
      },
      rows: [
        {
          speed: 0.6,
          stride: 1.11,
          deviation: 0.13,
          stance: 0.62,
          hindStance: 0.56,
        },
        {
          speed: 0.9,
          stride: 1.11,
          deviation: 0.13,
          stance: 0.62,
          hindStance: 0.56,
        },
      ],
    },
    trot: {
      ...EQUINE_GAIT_TABLE.gaits.trot!,
      change: { type: "speed", speed: 2.69 },
      nod: { range: 0, timing: "bob" },
      phases: { leftFore: 0, rightFore: 0.5, leftHind: 0.5, rightHind: 0 },
      rows: [
        {
          speed: 2.69,
          stride: 0.57,
          deviation: 0,
          stance: 0.23,
          hindStance: 0.21,
        },
      ],
    },
    gallop: {
      ...EQUINE_GAIT_TABLE.gaits.gallop!,
      change: { type: "speed", speed: 4.34 },
      nod: { range: 0, timing: "lead" },
      phases: { leftFore: 0, rightFore: 0.8, leftHind: 0.6, rightHind: 0.3 },
      rows: [
        {
          speed: 4.34,
          stride: 0.45,
          deviation: 0,
          stance: 0.14,
          hindStance: 0.16,
        },
      ],
    },
  },
  // The default height for a query, the pet cohort's mean in Huson, Srikanth and Ellis 2025, Genes 16:1355, Table 1.
  reference: 0.5692,
  scaling: "absolute",
  hysteresis: 0,
  follow: EQUINE_GAIT_FOLLOW,
};
