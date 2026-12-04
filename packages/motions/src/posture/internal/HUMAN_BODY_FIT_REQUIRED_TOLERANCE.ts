import { HUMAN_BODY_FIT_MM } from "./HUMAN_BODY_FIT_MM";
import { HUMAN_SEQUENTIAL_CONVEX_DEFAULTS } from "../../internal/sequential-convex/HUMAN_SEQUENTIAL_CONVEX_DEFAULTS";

/*
 * A hard equality's numerical acceptance, from SCO's solved row units.
 */
export const HUMAN_BODY_FIT_REQUIRED_TOLERANCE: number =
  HUMAN_SEQUENTIAL_CONVEX_DEFAULTS.cntTolerance / HUMAN_BODY_FIT_MM;
