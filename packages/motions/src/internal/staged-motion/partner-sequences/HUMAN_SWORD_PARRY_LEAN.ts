/**
 * How far a parrying blade may lean from the line square to the attacker's,
 * degrees, and it turns freely about its own line, so the hand that holds it
 * as it took it can close the parry: the friction angle of steel sliding on
 * steel, `atan 0.57` (Serway and Jewett, Physics for Scientists and
 * Engineers, the table of coefficients of friction), so the attacking blade
 * pressing on the parrying one does not slide along it toward the hand.
 */
export const HUMAN_SWORD_PARRY_LEAN: number = (Math.atan(0.57) * 180) / Math.PI;
