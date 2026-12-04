import { WALK_REACH_TWIST } from "../../../compose/locomotion/WALK_REACH_TWIST";

/*
 * A handler's feet turning on the spot to follow a moving bearing: pivot steps,
 * each the foot on the side of the turn swinging round the centre first and the
 * other following, taken whenever the bearing has moved `TRIGGER` from the
 * feet.
 *
 * A step lays the feet `TRIGGER` past where the bearing will be when it ends,
 * so the pelvis, which faces the bearing, runs from that lead back through the
 * feet's heading to the same lag behind before the next step; between steps the
 * feet stand. The heading the pelvis keeps from the feet is the hip's own
 * rotation, bounded by `walkReach.TWIST`; a bearing that outruns the steps
 * beyond it is refused.
 */
/*
 * The lag of the bearing behind the feet that starts a step, and the lead a
 * step lays them ahead of it, degrees (provisional): a third of the hip's
 * twist, leaving the rest for the turn while a step is under way.
 */
export const HUMAN_LUNGE_PIVOT_TRIGGER: number = WALK_REACH_TWIST / 3;
