/*
 * Riding: a seated person carried by a support that moves by itself, such as a
 * car, a bicycle or a horse given to the performance as a moving prop
 * (`AutoMovieMotionHumanObject.prop` with a motion).
 *
 * The rider sits down on the support first (`sit` on its seat where it stands
 * at that second; `AutoMovieMotionHumanObject.seat` reads a saddle with its pedals or
 * stirrups) and then rides it: the seated posture is carried rigidly with the
 * support, turning, leaning and pitching as it does, the seat and each foot
 * that rested on it bearing on it, so nothing slides in the support's frame.
 * The arms, the hands, the head and the trunk's turn are yielded, so steering,
 * holding on, waving, looking and aiming from the saddle are actions performed
 * over the ride. Register `HumanRide.ride` to use it.
 *
 * With `rising` the rider posts to a trot, by a stride time or on the strides
 * of a cue track; with `feet` each foot stays on a part that moves within the
 * support, a pedal on its crank or a stirrup; with `hands` each hand holds a
 * grip, a rein or a wheel's rim and follows it the same way, the trunk leaning
 * to keep the grips in reach. With `equestrian` the rider can articulate
 * relative to the saddle on the horse's touchdown clock, ride an authored jump,
 * or turn over one shoulder on a film cue. The ride passes its original seat on
 * as its base for dismounting.
 */
/**
 * Seconds by which both hands hold the points they are to hold and a placed
 * foot bears on its rest (provisional). Skill and seed time each hand's
 * reach within it (`humanRideReach`).
 */
export const HUMAN_RIDE_TAKE: number = 0.6;
