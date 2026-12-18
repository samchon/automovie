import type {
  AutoMovieQuadrupedGait,
  AutoMovieQuadrupedLimb,
  IAutoMovieGaitTable,
} from "@automovie/interface";

import { EQUINE_GAIT_CANTER } from "./EQUINE_GAIT_CANTER";
import { EQUINE_GAIT_FOLLOW } from "./EQUINE_GAIT_FOLLOW";
import { EQUINE_GAIT_GALLOP } from "./EQUINE_GAIT_GALLOP";
import { EQUINE_GAIT_PIAFFE } from "./EQUINE_GAIT_PIAFFE";
import { EQUINE_GAIT_REFERENCE } from "./EQUINE_GAIT_REFERENCE";
import { EQUINE_GAIT_TROT } from "./EQUINE_GAIT_TROT";
import { EQUINE_GAIT_WALK } from "./EQUINE_GAIT_WALK";
import { QUADRUPED_GAIT_LIMBS } from "./QUADRUPED_GAIT_LIMBS";

/**
 * The horse's gaits.
 *
 * - Walk to trot: Froude number 0.35 across nine horses of 90 to 720 kg (Griffin,
 *   Kram, Wickler and Hoyt 2004, J Exp Biol 207:4215, abstract,
 *   https://journals.biologists.com/jeb/article/207/24/4215/2679/Biomechanical-and-energetic-determinants-of-the).
 * - Trot to canter: 5 m/s for a 170 kg pony, rising with mass to the power 0.216
 *   (Heglund and Taylor 1988, J Exp Biol 138:301,
 *   https://doi.org/10.1242/jeb.138.1.301, read in a summary).
 * - Canter to gallop: the middle of the two gaits' overlapping speeds,
 *   provisional. No measured change was found.
 * - Passage: each hind lands 0.03 of a stride before its diagonal fore, the 30 ms
 *   diagonal advanced placement over a stride near one second (Weishaupt et al.
 *   2009 and Holmström et al. 1994, as Clayton and Hobbs 2019 report them).
 * - Rein-back: the diagonal two-beat without suspension of the FEI Dressage
 *   Judging Manual (2024) on the walk's clock, provisional. No measured clock was
 *   found.
 * - `hysteresis`: provisional. No measured difference between a horse's changes up
 *   and down was found.
 */
export const EQUINE_GAIT_TABLE: IAutoMovieGaitTable<
  AutoMovieQuadrupedGait,
  AutoMovieQuadrupedLimb
> = {
  limbs: QUADRUPED_GAIT_LIMBS,
  order: ["walk", "trot", "canter", "gallop"],
  explicit: ["passage", "piaffe", "reinBack"],
  backward: "reinBack",
  collected: { passage: "trot", piaffe: "trot" },
  gaits: {
    walk: EQUINE_GAIT_WALK,
    trot: { ...EQUINE_GAIT_TROT, change: { type: "froude", froude: 0.35 } },
    canter: {
      ...EQUINE_GAIT_CANTER,
      change: { type: "mass", speed: 5, mass: 170, exponent: 0.216 },
    },
    gallop: { ...EQUINE_GAIT_GALLOP, change: { type: "overlap" } },
    passage: {
      ...EQUINE_GAIT_PIAFFE,
      phases: { leftFore: 0, rightFore: 0.5, leftHind: 0.47, rightHind: 0.97 },
    },
    piaffe: EQUINE_GAIT_PIAFFE,
    reinBack: { ...EQUINE_GAIT_WALK, phases: EQUINE_GAIT_TROT.phases },
  },
  reference: EQUINE_GAIT_REFERENCE,
  hysteresis: 0.2,
  follow: EQUINE_GAIT_FOLLOW,
};
