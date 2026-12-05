import type {
  IAutoMovieMotionHumanPrehension,
  IAutoMovieQuaternion,
  IAutoMovieSuperposeMinimumJerk,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineMotionTrajectory,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import { PREHENSION_APPROACH } from "./PREHENSION_APPROACH";

/*
 * Reach to grasp as two coupled components, the model of prehension since
 * Jeannerod (1981, 1984): the transport carries the hand to the object and the
 * grasp shapes the hand, opening it to a peak aperture during the transport and
 * closing it on the object as the transport ends. Every number here belongs to
 * the reaching and grasping family; none is borrowed from striking or
 * locomotion.
 *
 * - Movement time. McIntosh, Mon-Williams and Tresilian (2018, J. Exp. Psychol.
 *   Hum. Percept. Perform. 44:1022, table 1) found reach-to-grasp time poorly
 *   fitted by Fitts' law and well fitted by a two-factor model, `MT = a + b lg
 *   A + c W` for the grasped width, with the group fit a = -306.07 ms, b =
 *   297.27 ms per decade of amplitude A in millimetres and c = 0.65 ms per
 *   millimetre of width W (r^2 = 0.97). Amplitudes below the study's shortest
 *   (170 mm) take its value, since the fit is not valid there; skill varies the
 *   duration through the cross-task timing variability (`HumanSkill.jitter`),
 *   no study of reaching speed by proficiency having been located.
 * - Peak aperture. It scales with the object's width with a slope of about 0.8
 *   (Smeets and Brenner 1999, Motor Control 3:237, as cited by Utz et al.
 *   2015); the intercept, 25 mm, is provisional (the full regression was not
 *   reachable): it keeps the peak 5 mm above the widest graspable object, about
 *   100 mm (McIntosh et al. 2018's hypothetical maximum grip).
 * - Peak timing. Aperture peaks at 60 to 70 % of the transport (Jeannerod 1984,
 *   J. Mot. Behav. 16:235); a seeded draw places it inside that band.
 *
 * The transport path superposes two minimum-jerk units (Flash and Hogan 1985;
 * Flash and Henis 1991): the first carries the wrist from where it is to an
 * approach point set back from the grasp along the object's approach axis, the
 * second, overlapping its end, carries it the last stretch along that axis onto
 * the grasp, so the hand arrives moving along the approach and never through
 * the object, as the deceleration phase of a reach to grasp is the longer one
 * (McIntosh 2018, time after peak speed). Both units end at rest, so the wrist
 * stops exactly on the grasp with zero velocity and acceleration. The hand
 * turns to its grasp rotation on a minimum-jerk slerp finished by the second
 * unit's start, so it is oriented before the final approach.
 */
/**
 * Plan a transport.
 * Parameter from: The wrist's start, metres.
 * Parameter to: The wrist's grasp point, metres.
 * Parameter approach: The unit direction the hand arrives along (into the
 * object).
 * Parameter setback: How far back along the approach the first unit ends, metres;
 * 0 for a direct reach.
 * Parameter rotation: The hand's world rotation at the start and at the grasp.
 * Parameter duration: The transport's duration.
 * Returns: The transport.
 * When duration is not positive.
 */
export function preparePrehensionTransport(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  approach: IAutoMovieVector3,
  setback: number,
  rotation: IAutoMovieMotionHumanPrehension.ITransportRotation,
  duration: number,
): IAutoMovieMotionHumanPrehension.ITransport {
  if (duration <= 0) throw new Error("A transport lasts a positive time");
  const via: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    to,
    AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.normalize(approach),
      setback,
    ),
  );
  // A direct reach has no approach stretch: one unit spans the whole time,
  // so its peak speed is the minimum-jerk 1.875 times the mean and not the
  // first unit's share squeezed into three quarters of it.
  const units: IAutoMovieSuperposeMinimumJerk.IUnit[] =
    setback === 0
      ? [
          {
            displacement: AutoMovieEngineVector3.subtract(to, from),
            start: 0,
            end: duration,
          },
        ]
      : [
          {
            displacement: AutoMovieEngineVector3.subtract(via, from),
            start: 0,
            end: PREHENSION_APPROACH.end * duration,
          },
          {
            displacement: AutoMovieEngineVector3.subtract(to, via),
            start: PREHENSION_APPROACH.start * duration,
            end: duration,
          },
        ];
  // The hand is oriented by the time the approach unit starts; a direct
  // reach has no approach unit, so its turn spans the whole transport, as
  // its one position unit does.
  const turning: number =
    setback === 0 ? duration : PREHENSION_APPROACH.start * duration;
  const turned: (ratio: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareSlerp(rotation.from, rotation.to);
  const course: ReturnType<
    typeof AutoMovieEngineMotionTrajectory.prepareSuperposeMinimumJerkPosition
  > =
    AutoMovieEngineMotionTrajectory.prepareSuperposeMinimumJerkPosition(
      units,
    );
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return {
    duration,
    wrist: (t: number): IAutoMovieVector3 =>
      course(from, Math.min(duration, Math.max(0, t))),
    turn: (t: number): IAutoMovieQuaternion => turned(share(t / turning)),
  };
}
