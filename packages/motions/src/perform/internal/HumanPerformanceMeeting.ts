import { AutoMovieEngineText } from "@automovie/engine";
import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanSkill,
  IAutoMovieMotionMeeting,
  IAutoMovieMotionMeetingKind,
  IAutoMovieMotionMeetingRole,
} from "@automovie/interface";

import { motionMeeting } from "../../compose/internal/motionMeeting";
import { poseBones } from "../../posture/internal/poseBones";
import { HumanPerformanceRead } from "./HumanPerformanceRead";
import { HumanPerformanceStyle } from "./HumanPerformanceStyle";

/*
 * The action context's meeting reader (`IHumanActionContext.meeting`): one
 * record per meeting, computed by the role planned first from where every role
 * stands at its start, and read by every other role while it lies ahead of its
 * own start. Each role states whether a seat bears it then
 * (`motionMeeting.IRole.seated`): this role from its entry's supports,
 * a partner from the seat window its placed action holds open at that second.
 */
export namespace HumanPerformanceMeeting {
  /*
   * The meeting reader of one placed action.
   * Parameter self: The performance's state.
   * Parameter subject: The action's performer.
   * Parameter body: The performer's body.
   * Parameter entry: The state the action is entered from.
   * Parameter start: The film second of the action's time zero.
   * Parameter family: The action's family, whose skill each role reads.
   * Returns: The reader.
   */
  export function reader(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
    body: IAutoMovieMotionHumanBody,
    entry: IAutoMovieMotionHumanEntryState,
    start: number,
    family: AutoMovieMotionHumanActionKey,
  ): IAutoMovieMotionHumanActionContext["meeting"] {
    // Each role's skill for this family, so a kind's timing reads every
    // role's approach at its own performer's skill whichever role plans.
    function skill(of: string): IAutoMovieMotionHumanSkill {
      const person: IAutoMovieMotionHumanSegment.IPerson =
        HumanPerformanceRead.person(self, of);
      return HumanPerformanceStyle.skill(person.performer, family, person.skill);
    }
    return (
      kind: IAutoMovieMotionMeetingKind,
      role: string,
      partner?: ReaderPartner,
      window?: IAutoMovieMotionMeeting.IWindow,
    ): IAutoMovieMotionMeeting => {
      const context: IReaderContext = { start };
      const own: IAutoMovieMotionMeetingRole = {
        name: role,
        subject,
        body,
        posture: entry.posture,
        bones: poseBones(body, entry.pose),
        seated: entry.supports.some(
          (s: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
            s.kind === "seat",
        ),
        entry: { posture: entry.posture, pose: entry.pose },
        skill: skill(subject),
      };
      const others: readonly IAutoMovieMotionHumanActionContext.IPartner[] =
        partner === undefined ? [] : "subject" in partner ? [partner] : partner;
      if (others.length === 0)
        return motionMeeting(kind, [own], context, window);

      // The role planned first computes the meeting; every other reads
      // that record while it still lies ahead of its own start. The key
      // names the whole cast in one order, so each role finds it.
      const key: string = `${kind.name}|${[
        subject,
        ...others.map(
          (other: IAutoMovieMotionHumanActionContext.IPartner): string =>
            other.subject,
        ),
      ]
        .sort(AutoMovieEngineText.compareCodeUnits)
        .join("|")}|${window?.from ?? ""}|${window?.to ?? ""}`;
      const kept = self.meetings.get(key);
      if (
        kept !== undefined &&
        kept.subject !== subject &&
        kept.meeting.instants.relax > start
      )
        return kept.meeting;
      const meeting: IAutoMovieMotionMeeting = motionMeeting(
        kind,
        [
          own,
          ...others.map(
            (
              other: IAutoMovieMotionHumanActionContext.IPartner,
            ): IAutoMovieMotionMeetingRole => {
              const posture: IAutoMovieMotionHumanPosture =
                HumanPerformanceRead.posture(self, other.subject, start);
              return {
                name: other.role,
                subject: other.subject,
                body: HumanPerformanceRead.person(self, other.subject).performer
                  .body,
                posture,
                bones: HumanPerformanceRead.bones(self, other.subject, start),
                seated: seated(
                  HumanPerformanceRead.segments(self, other.subject),
                  start,
                ),
                entry: {
                  posture,
                  pose: HumanPerformanceRead.pose(self, other.subject, start),
                },
                skill: skill(other.subject),
              };
            },
          ),
        ],
        context,
        window,
      );
      self.meetings.set(key, { subject, meeting });
      return meeting;
    };
  }

  /*
   * Whether a seat bears a performer at a film second: the action active then
   * holds a seat window open at its share of that second.
   * Parameter segments: The performer's placed actions.
   * Parameter seconds: Film seconds.
   * Returns: Whether a seat bears the performer.
   */
  export function seated(
    segments: readonly IAutoMovieMotionHumanSegment[],
    seconds: number,
  ): boolean {
    const active: IAutoMovieMotionHumanSegment | undefined =
      segments.find(
        (s: IAutoMovieMotionHumanSegment): boolean =>
          s.entryTime <= seconds && seconds < s.end,
      ) ?? segments[segments.length - 1];
    if (active === undefined) return false;
    const duration: number = active.plan.duration;
    const placed: number = Math.min(
      active.start + duration,
      Math.max(active.start, seconds),
    );
    // Compare on the film clock so a rounded share at the inclusive edge
    // cannot lose a contact that starts or ends at that film second.
    return active.plan.contacts.some(
      (w: IAutoMovieMotionHumanContactWindow): boolean =>
        w.kind === "seat" &&
        active.start + w.from * duration <= placed &&
        placed <= active.start + w.to * duration,
    );
  }
}

/*
 * The record of `IReaderContext`'s site.
 */
type IReaderContext = { start: number };

/*
 * The alternatives of `ReaderPartner`'s site.
 */
type ReaderPartner =
  | IAutoMovieMotionHumanActionContext.IPartner
  | readonly IAutoMovieMotionHumanActionContext.IPartner[];
