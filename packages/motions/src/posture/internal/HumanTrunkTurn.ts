/*
 * The range-share trunk turn's former owner: `turned` now lives in the trunk's
 * one solver (`HumanTrunkPose`), behind the public `AutoMovieMotionHumanTrunk`
 * in `authoring/`. This name re-exports that solver until its readers move to
 * the public owner, and is then deleted.
 */
export { HumanTrunkPose as HumanTrunkTurn } from "../../compose/internal/HumanTrunkPose";
