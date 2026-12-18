import type { AutoMovieMotionEquineGait } from "../../primitives/legged/quadruped/AutoMovieMotionEquineGait";
import type { AutoMovieMotionQuadrupedGait } from "../../primitives/legged/quadruped/AutoMovieMotionQuadrupedGait";
import { EQUINE_GAIT_FOX_TROT } from "./EQUINE_GAIT_FOX_TROT";
import { EQUINE_GAIT_PACE } from "./EQUINE_GAIT_PACE";
import { EQUINE_GAIT_PASO_LLANO } from "./EQUINE_GAIT_PASO_LLANO";
import { EQUINE_GAIT_RACK } from "./EQUINE_GAIT_RACK";
import { EQUINE_GAIT_RUNNING_WALK } from "./EQUINE_GAIT_RUNNING_WALK";
import { EQUINE_GAIT_TABLE } from "./EQUINE_GAIT_TABLE";
import { EQUINE_GAIT_TOLT } from "./EQUINE_GAIT_TOLT";

/**
 * Each breed's gaits: the horse's, with the breed's own taken only when named.
 * The Paso Fino's paso corto uses the fox trot's clock and footfalls.
 */
export const EQUINE_GAIT_BREEDS: Readonly<
  Record<AutoMovieMotionEquineGait.Breed, AutoMovieMotionQuadrupedGait.ITable>
> = {
  warmblood: EQUINE_GAIT_TABLE,
  icelandic: {
    ...EQUINE_GAIT_TABLE,
    explicit: ["passage", "piaffe", "reinBack", "tolt", "pace"],
    gaits: {
      ...EQUINE_GAIT_TABLE.gaits,
      tolt: EQUINE_GAIT_TOLT,
      pace: EQUINE_GAIT_PACE,
    },
  },
  walking: {
    ...EQUINE_GAIT_TABLE,
    explicit: ["passage", "piaffe", "reinBack", "runningWalk"],
    gaits: { ...EQUINE_GAIT_TABLE.gaits, runningWalk: EQUINE_GAIT_RUNNING_WALK },
  },
  racking: {
    ...EQUINE_GAIT_TABLE,
    explicit: ["passage", "piaffe", "reinBack", "rack"],
    gaits: { ...EQUINE_GAIT_TABLE.gaits, rack: EQUINE_GAIT_RACK },
  },
  foxTrotter: {
    ...EQUINE_GAIT_TABLE,
    explicit: ["passage", "piaffe", "reinBack", "foxTrot"],
    gaits: { ...EQUINE_GAIT_TABLE.gaits, foxTrot: EQUINE_GAIT_FOX_TROT },
  },
  peruvian: {
    ...EQUINE_GAIT_TABLE,
    explicit: ["passage", "piaffe", "reinBack", "pasoLlano"],
    gaits: { ...EQUINE_GAIT_TABLE.gaits, pasoLlano: EQUINE_GAIT_PASO_LLANO },
  },
  pasoFino: {
    ...EQUINE_GAIT_TABLE,
    explicit: ["passage", "piaffe", "reinBack", "pasoCorto"],
    gaits: { ...EQUINE_GAIT_TABLE.gaits, pasoCorto: EQUINE_GAIT_FOX_TROT },
  },
};
