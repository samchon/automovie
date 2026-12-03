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

import { prepareMotionMeeting } from "../../compose/internal/prepareMotionMeeting";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { HumanPerformanceRead } from "./HumanPerformanceRead";
import { HumanPerformanceStyle } from "./HumanPerformanceStyle";
import { preparePlaceDemandedHumanPerformer } from "./preparePlaceDemandedHumanPerformer";

/*
 * The action context's meeting reader (`IHumanActionContext.meeting`): one
 * record per meeting, computed by the role planned first from where and when
 * every role sets out, and read by every other role while it lies ahead of its
 * own start. A partner's actions are placed before the record is computed, so
 * each role sets out when its own earlier actions end and the contact waits
 * for the later arrival (`motionMeeting`), as a handshake or a high five meets
 * when the slower hand arrives. Each role states whether a seat bears it then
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
      return HumanPerformanceStyle.skill(
        person.performer,
        family,
        person.skill,
      );
    }
    const bones: IHumanPoseBones = preparePoseBones(body);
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
        bones: bones(entry.pose),
        seated: entry.supports.some(
          (s: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
            s.kind === "seat",
        ),
        entry: { posture: entry.posture, pose: entry.pose },
        skill: skill(subject),
        start,
      };
      const others: readonly IPartner[] =
        partner === undefined ? [] : "subject" in partner ? [partner] : partner;
      if (others.length === 0)
        return prepareMotionMeeting(kind)([own], context, window);

      // The role planned first computes the meeting; every other reads
      // that record while it still lies ahead of its own start.
      const cast: readonly string[] = HumanPerformanceMeeting.cast([
        subject,
        ...others.map((o: IPartner): string => o.subject),
      ]);
      function reused(): IAutoMovieMotionMeeting | undefined {
        const kept:
          | IAutoMovieMotionHumanPerformanceState.IMeetingRecord
          | undefined = [...self.meetings].reverse().find(
          (
            record: IAutoMovieMotionHumanPerformanceState.IMeetingRecord,
          ): boolean =>
            record.act === kind.name &&
            HumanPerformanceMeeting.plays(record.cast, cast) &&
            record.window?.start === window?.start &&
            record.window?.end === window?.end,
        );
        return kept !== undefined &&
          kept.subject !== subject &&
          kept.meeting.instants.relax > start
          ? kept.meeting
          : undefined;
      }
      const early: IAutoMovieMotionMeeting | undefined = reused();
      if (early !== undefined) return early;
      // A partner placed whole plans the meeting in its own part, reading
      // this role where its placed actions end, and this role reads that
      // record.
      HumanPerformanceMeeting.place(self, others);
      const planned: IAutoMovieMotionMeeting | undefined = reused();
      if (planned !== undefined) return planned;
      const meeting: IAutoMovieMotionMeeting = prepareMotionMeeting(kind)(
        [
          own,
          ...others.map(
            (
              other: IAutoMovieMotionHumanActionContext.IPartner,
            ): IAutoMovieMotionMeetingRole => {
              const time: number = HumanPerformanceMeeting.prepareSetsOut(
                self,
                other.subject,
              )(start);
              const posture: IAutoMovieMotionHumanPosture =
                HumanPerformanceRead.preparePosture(self, other.subject)(time);
              return {
                name: other.role,
                subject: other.subject,
                body: HumanPerformanceRead.person(self, other.subject).performer
                  .body,
                posture,
                bones: HumanPerformanceRead.prepareBones(
                  self,
                  other.subject,
                )(time),
                start: time,
                seated: prepareSeated(
                  HumanPerformanceRead.segments(self, other.subject),
                )(time),
                entry: {
                  posture,
                  pose: HumanPerformanceRead.preparePose(
                    self,
                    other.subject,
                  )(time),
                },
                skill: skill(other.subject),
              };
            },
          ),
        ],
        context,
        window,
      );
      self.meetings.push({ act: kind.name, cast, window, subject, meeting });
      return meeting;
    };
  }

  /*
   * A mutual act's whole cast in one order, so each role of it finds the one
   * record.
   * Parameter subjects: Every performer's subject id, in any order.
   * Returns: The subject ids in code-unit order.
   */
  export function cast(subjects: readonly string[]): readonly string[] {
    return [...subjects].sort(AutoMovieEngineText.compareCodeUnits);
  }

  /*
   * Whether two casts in one order are the same.
   */
  export function plays(a: readonly string[], b: readonly string[]): boolean {
    return (
      a.length === b.length &&
      a.every((subject: string, i: number): boolean => subject === b[i])
    );
  }

  /*
   * Place each partner's actions before a mutual act's record is computed, as
   * any read of a person whose part still waits is
   * (`placeDemandedHumanPerformer`), so the record knows the second each
   * partner sets out. A partner whose part waits on this one (a cycle) is
   * left where its placed actions end, holding its last pose.
   * Parameter self: The resolving performance.
   * Parameter others: The partners.
   */
  export function place(
    self: IAutoMovieMotionHumanPerformanceState,
    others: readonly IPartner[],
  ): void {
    for (const other of others)
      preparePlaceDemandedHumanPerformer(
        self,
        HumanPerformanceRead.person(self, other.subject),
        other.subject,
        (): string => "partner",
      )(Infinity, true);
  }

  /*
   * The second a partner sets out for its part of a mutual act while that part
   * waits: where its placed actions end, or later where the part holding its
   * next actions starts (`horizon`), the partner holding its last pose until
   * then.
   * Parameter self: The resolving performance.
   * Parameter of: The partner's subject id.
   * Returns: The reader of film seconds at the reading action's start, read once
   * all the partner's actions are placed.
   */
  export function prepareSetsOut(
    self: IAutoMovieMotionHumanPerformanceState,
    of: string,
  ): (start: number) => number {
    const person: IAutoMovieMotionHumanSegment.IPerson =
      HumanPerformanceRead.person(self, of);
    return (start: number): number =>
      person.intended.length > person.segments.length
        ? Math.max(
            person.segments.at(-1)?.end ?? 0,
            self.horizon?.(of) ?? -Infinity,
          )
        : start;
  }

  /*
   * Whether a seat bears a performer at a film second: the action active then
   * holds a seat window open at its share of that second.
   * Parameter segments: The performer's placed actions.
   * Returns: The reader of whether a seat bears the performer.
   */
  export function prepareSeated(
    segments: readonly IAutoMovieMotionHumanSegment[],
  ): (t: number) => boolean {
    return (t: number): boolean => {
      const active: IAutoMovieMotionHumanSegment | undefined =
        segments.find(
          (s: IAutoMovieMotionHumanSegment): boolean =>
            s.entryTime <= t && t < s.end,
        ) ?? segments[segments.length - 1];
      if (active === undefined) return false;
      const duration: number = active.motion.end;
      const end: number = active.offset + duration;
      const placed: number = Math.min(end, Math.max(active.offset, t));
      // Compare on the film clock so a rounded share at the edge cannot lose a
      // contact that starts at that film second; a contact that runs to the
      // action's end holds its last second.
      return active.motion.contacts.some(
        (w: IAutoMovieMotionHumanContactWindow): boolean =>
          w.kind === "seat" &&
          active.offset + w.start * duration <= placed &&
          (placed < active.offset + w.end * duration ||
            active.offset + w.end * duration >= end),
      );
    };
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

/*
 * Another performer of a mutual act.
 */
type IPartner = IAutoMovieMotionHumanActionContext.IPartner;

