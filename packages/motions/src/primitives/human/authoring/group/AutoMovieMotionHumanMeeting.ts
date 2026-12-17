import type {
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPartCue,
  IAutoMovieMotionHumanPartHandClose,
  IAutoMovieMotionHumanPartMeetingLink,
  IAutoMovieMotionHumanPartMeetingPose,
  IAutoMovieMotionHumanPhasesRanged,
  IAutoMovieMotionHumanPhasesUntil,
} from "@automovie/interface";

import { HUMAN_MEETING_KINDS } from "../../../../internal/meeting-contacts/HUMAN_MEETING_KINDS";
import { declareHumanMeetingShare } from "../../../../internal/meeting-contacts/declareHumanMeetingShare";

/**
 * Declares what performers do together: where they touch, how long, and what each
 * waits for.
 *
 * Every performer of the act declares the same roles. Put the roles on one
 * `agreed` clock, so that they arrive together, and give each role's own hand the
 * place `share` names for it. The compiler finds the place from both bodies.
 *
 * @example
 *   // A high five: both palms arrive, rebound and part.
 *   const shared = AutoMovieMotionHumanMeeting.share({
 *     kind: "highFive",
 *     roles: [
 *       { name: "initiator", subject: "ada", side: "right" },
 *       { name: "responder", subject: "ben", side: "right" },
 *     ],
 *   });
 *   const palm = AutoMovieMotionHumanReach.arm<"approach" | "contact" | "back" | "end">({
 *     side: "right",
 *     stages: [
 *       {
 *         type: "goal",
 *         goal: {
 *           effector: { type: "hand", side: "right", surface: "palm" },
 *           target: shared.frames.initiator!,
 *           align: "contact",
 *         },
 *         start: "contact",
 *         end: "back",
 *       },
 *     ],
 *     back: "end",
 *   });
 */
export namespace AutoMovieMotionHumanMeeting {
  /**
   * List the kinds of contact made together: each kind's roles, the surface and
   * height each role offers, and how long the contact lasts, with its source.
   *
   * @returns A fresh copy of the table.
   */
  export function kinds(): Record<
    IAutoMovieMotionHumanMeeting.Kind,
    IAutoMovieMotionHumanMeeting.IKind
  > {
    return structuredClone(HUMAN_MEETING_KINDS);
  }

  /**
   * Name the place where each role makes a contact of one kind.
   *
   * The hands meet between the two bodies, at the kind's height and the same
   * share of both reaches, unless `at` names the point. Use `width` as the goal of
   * the `aimed` approach and `dwell` as the length of the contact.
   *
   * @param props The kind, its roles, and the prop or the point.
   */
  export function share(
    props: IAutoMovieMotionHumanMeeting.IShare,
  ): IAutoMovieMotionHumanMeeting.IShared {
    return declareHumanMeetingShare(props);
  }

  /**
   * State how long the hands of a shared contact stay together, as a phase's
   * length.
   *
   * @param shared The contact from `share`.
   */
  export function dwell(
    shared: IAutoMovieMotionHumanMeeting.IShared,
  ): IAutoMovieMotionHumanPhasesRanged {
    return shared.dwell;
  }

  /**
   * Close a hand round a partner's same-side hand, as in a handshake.
   *
   * Both performers declare it. Bring the palms together with `share` first.
   *
   * @param props The partner, the hand and the window.
   */
  export function clasp<Instant extends string>(
    { partner, ...props }: IAutoMovieMotionHumanMeeting.IClasp<Instant>,
  ): IAutoMovieMotionHumanPartHandClose<Instant> {
    return {
      type: "handClose",
      props: {
        ...props,
        target: {
          type: "site",
          entity: partner,
          site: props.side === "left" ? "palmLeft" : "palmRight",
        },
      },
    };
  }

  /**
   * Keep hands, an elbow, a forearm or the chest on a partner while both move.
   *
   * With `lead` the performer moves by the composition's own base. With `follow`
   * the performer walks after the action named by `anchor`, its footfalls behind
   * by `delay` or by the performer's own response to touch. `compliance` lets the
   * follower give like a damped spring.
   *
   * Keeping the hands in contact while stepping follows Sawers et al. (2017,
   * doi:10.1186/s12984-017-0217-2) and Charbonneau et al. (arXiv:2408.05301v3,
   * §§3.2, 4).
   *
   * @param props The partner, the holds, the role and the window.
   */
  export function link<Instant extends string>(
    props: IAutoMovieMotionHumanPartMeetingLink<Instant>["props"],
  ): IAutoMovieMotionHumanPartMeetingLink<Instant> {
    return { type: "meetingLink", props };
  }

  /**
   * Wait for another performer's or an entity's event, as a phase's length.
   *
   * The phase ends `delay` seconds after the event, or after the performer's own
   * reaction time.
   *
   * @param props The partner, its event and the delay.
   */
  export function wait(
    { partner, event, delay }: IAutoMovieMotionHumanMeeting.IWait,
  ): IAutoMovieMotionHumanPhasesUntil {
    return {
      type: "until",
      against: partner,
      event,
      after: delay ?? { type: "latency", stimulus: `${partner}.${event}` },
    };
  }

  /**
   * Give an animal, a vehicle or another entity a cue it answers with its own
   * movement, such as a rider's leg aid.
   *
   * The cue moves no part of the body. Declare the gesture that gives it apart.
   *
   * @param props The entity, the cue's name in its vocabulary and the instant.
   */
  export function cue<Instant extends string>(
    props: IAutoMovieMotionHumanPartCue<Instant>["props"],
  ): IAutoMovieMotionHumanPartCue<Instant> {
    return { type: "cue", props };
  }

  /**
   * Hold a key pose of two or more performers, such as an embrace or a lift,
   * fitted to their own bodies.
   *
   * The named joints keep their offsets and the anchored ones their points, as in
   * Ho, Komura and Tai (2010, https://doi.org/10.1145/1778765.1778770). Every
   * performer declares the same pose with its own `role`.
   *
   * @param props The roles, the frame, the key pose, its contacts and the window.
   */
  export function mesh<Instant extends string>(
    props: IAutoMovieMotionHumanPartMeetingPose<Instant>["props"],
  ): IAutoMovieMotionHumanPartMeetingPose<Instant> {
    return { type: "meetingPose", props };
  }
}
