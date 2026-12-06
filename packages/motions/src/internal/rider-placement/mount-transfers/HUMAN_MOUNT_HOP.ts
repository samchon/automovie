/*
 * The shapes of getting onto and off a high seat (`HumanMountOn`,
 * `HumanMountOff`): a bar stool, a saddle, a wall. Each length is a share of
 * the body's own thigh, so one value fits every body, and each value is
 * provisional: no measurement of mounting was read.
 *
 * `sit` gets onto such a seat and `rise` gets off it. The seat comes from
 * `AutoMovieMotionHumanObject.seat`, which reads the object's foot rests with it, and
 * `HumanRide.ride` then carries the seated body with a support that moves.
 */
/**
 * How far above a high seat the seat socket passes before it sets down or
 * after it leaves sideways, thigh lengths (provisional).
 */
export const HUMAN_MOUNT_HOP: number = 0.15;
