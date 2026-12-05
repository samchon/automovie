import { HUMAN_DRINKING_LEAN_STEP } from "./HUMAN_DRINKING_LEAN_STEP";

/*
 * How far a vessel is leaned toward the face at the lips, and turned there, so
 * the arm that brings it holds it as a person drinks: the least lean, in
 * `LEAN_STEP` degrees up to `LEAN`, whose fitted arm drinks with the vessel
 * where it was asked (`humanDrinkingArmDrinks`, its reached
 * axis within a `LEAN_STEP` of the asked one), with the facing
 * (`AutoMovieMotionHumanTouchUpright`) whose hand meets the vessel's axis best,
 * or for a vessel held by the grasp it was taken up by, the lean alone
 * (`held`). Held exactly upright at the lips the vessel asks the elbow up to
 * the shoulder's height; a drinker tips the glass at the lips with the elbow
 * low (Murphy, Willén and Sunnerhagen 2011).
 */

/**
 * The step between the leans toward the face a held vessel is tried at,
 * degrees (provisional).
 */
export const HUMAN_TOUCH_DRINK_LEAN_STEP: number = HUMAN_DRINKING_LEAN_STEP;
