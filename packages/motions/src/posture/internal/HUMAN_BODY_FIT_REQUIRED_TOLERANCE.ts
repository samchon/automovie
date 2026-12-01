import { HumanSequentialConvex } from "./HumanSequentialConvex";
import { HUMAN_BODY_FIT_MM } from "./HUMAN_BODY_FIT_MM";

/*
 * A hard equality's numerical acceptance, from SCO's solved row units.
 */
export const HUMAN_BODY_FIT_REQUIRED_TOLERANCE: number =
  HumanSequentialConvex.DEFAULTS.cntTolerance / HUMAN_BODY_FIT_MM;
