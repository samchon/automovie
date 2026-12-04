/**
 * How a resting head is aimed at a point: the kiss's lean from the hips and
 * neck flexion (`kissPose`) with a side bend shared over the neck and the head,
 * scored by the distance of the head's own region to the point. `solve` finds
 * the angles once by a coordinate search (the forward and the side lean on a
 * coarse grid, then the forward lean and the neck on a grid and the side lean
 * and the side bend on lines, the round repeated); `follow` then keeps the
 * region on a moving point at each second with one damped least-squares step on
 * the region's Jacobian at the solution (Wampler 1986; Buss 2004, "Introduction
 * to inverse kinematics with Jacobian transpose, pseudoinverse and damped least
 * squares methods"), the correction a held contact needs as the partner
 * breathes or turns.
 */
/**
 * The most the neck and the head bend to a side together, degrees
 * (provisional: about the cervical lateral flexion of a healthy adult, 40 to
 * 45 degrees).
 */
export const HEAD_REST_AIM_TILT: number = 40;
