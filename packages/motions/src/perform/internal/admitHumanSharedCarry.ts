import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanSharedCarry,
  IAutoMovieMotionPropLaunch,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { HumanPerformanceHold } from "./HumanPerformanceHold";
import { HumanPerformanceRead } from "./HumanPerformanceRead";
import { readHumanGrips } from "./readHumanGrips";
import { refuseHumanSharedCarry } from "./refuseHumanSharedCarry";

/*
 * Admit every declared shared carry against the realized segments and their
 * custody: each role is a played grip on its handle with its closure, settle
 * and release cues; no other carrier holds the prop over the interval; no
 * launch takes it then; and the prepared path begins at the prop's displayed
 * closure frame.
 */
export function admitHumanSharedCarry(
  self: IAutoMovieMotionHumanPerformanceState,
): void {
  if (self.sharedCarry === undefined) return;
  const segments: IAutoMovieMotionHumanSegment[] = [
    ...self.people.values(),
  ].flatMap(
    (person: IAutoMovieMotionHumanSegment.IPerson): IAutoMovieMotionHumanSegment[] => [
      ...person.segments,
      ...person.overlays,
    ],
  );
  for (const episodes of self.sharedCarry.values())
    for (const episode of episodes) {
      for (const role of episode.roles) admitRole(self, episode, role);
      const grips: IAutoMovieMotionHumanPerformanceState.IGrip[] =
        readHumanGrips(self, episode.prop);
      if (
        grips.some(
          (grip: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
            grip.from < episode.to &&
            grip.to > episode.from &&
            (grip.bone !== undefined ||
              grip.mount !== undefined ||
              !episode.roles.some(
                (
                  role: IAutoMovieMotionHumanSharedCarry.IPreparedRole,
                ): boolean =>
                  role.subject === grip.subject &&
                  role.hand === grip.side &&
                  role.from <= grip.from + SHARED_CLOCK &&
                  grip.to <= role.to + SHARED_CLOCK,
              )),
        )
      )
        refuseHumanSharedCarry(
          episode,
          "remove the conflicting carrier from the shared interval",
        );
      if (
        segments.some((segment: IAutoMovieMotionHumanSegment): boolean =>
          segment.motion.launches.some(
            (launch: IAutoMovieMotionPropLaunch): boolean => {
              const seconds: number = segment.start + launch.seconds;
              return (
                launch.prop === episode.prop &&
                segment.entryTime <= seconds &&
                seconds <= segment.end &&
                episode.from <= seconds &&
                seconds < episode.to
              );
            },
          ),
        )
      )
        refuseHumanSharedCarry(
          episode,
          "place the prop's launch outside the shared interval",
        );
      const previous: IAutoMovieRigidTransform = HumanPerformanceHold.prop(
        self,
        episode.prop,
        episode.from,
      );
      const first: IAutoMovieRigidTransform = episode.frame(episode.from);
      if (
        AutoMovieEngineVector3.distance(previous.position, first.position) >
          1e-6 ||
        AutoMovieEngineQuaternion.angle(previous.rotation, first.rotation) >
          0.001
      )
        refuseHumanSharedCarry(
          episode,
          "begin the prepared path at the prop's displayed closure frame",
        );
    }
}

/*
 * Use the realized segment and its named material grip, not a nominal event.
 */
function admitRole(
  self: IAutoMovieMotionHumanPerformanceState,
  episode: IAutoMovieMotionHumanSharedCarry.IPreparedEpisode,
  role: IAutoMovieMotionHumanSharedCarry.IPreparedRole,
): void {
  const person: IAutoMovieMotionHumanSegment.IPerson =
    HumanPerformanceRead.person(self, role.subject);
  const matches: IAutoMovieMotionHumanSegment[] = [
    ...person.segments,
    ...person.overlays,
  ].filter(
    (segment: IAutoMovieMotionHumanSegment): boolean =>
      segment.id === role.anchor,
  );
  const segment: IAutoMovieMotionHumanSegment | undefined = matches[0];
  if (
    matches.length !== 1 ||
    segment === undefined ||
    role.from < segment.entryTime - SHARED_CLOCK ||
    role.to > segment.end + SHARED_CLOCK
  )
    refuseHumanSharedCarry(
      episode,
      "play each named role through its complete grip and displayed verification",
    );
  const contacts: IAutoMovieMotionHumanPreparedContact[] =
    segment.motion.contacts.filter(
      (contact: IAutoMovieMotionHumanPreparedContact): boolean =>
        contact.kind === "grip" &&
        contact.part === `${role.hand}Hand` &&
        contact.support.kind === "prop" &&
        contact.support.carries !== false &&
        contact.support.subject === episode.prop &&
        contact.support.point === role.handle &&
        sameSharedSecond(
          Math.max(
            segment.entryTime,
            segment.start + contact.from * segment.motion.duration,
          ),
          role.from,
        ) &&
        sameSharedSecond(
          Math.min(
            segment.end,
            segment.start + contact.to * segment.motion.duration,
          ),
          role.to,
        ),
    );
  const cues: readonly ICue[] = [
    { name: "gripClosed", seconds: role.from },
    { name: "settled", seconds: episode.settled },
    { name: "release", seconds: role.to },
  ];
  if (
    contacts.length !== 1 ||
    cues.some(
      (cue: ICue): boolean =>
        segment.motion.events.filter(
          (event: IAutoMovieMotionEvent): boolean =>
            event.name === cue.name &&
            sameSharedSecond(
              segment.start + event.share * segment.motion.duration,
              cue.seconds,
            ),
        ).length !== 1,
    )
  )
    refuseHumanSharedCarry(
      episode,
      "match the played hand, handle and closure, settle and release seconds",
    );
}

/*
 * Placed event shares and grip shares use the same film clock tolerance.
 */
function sameSharedSecond(a: number, b: number): boolean {
  return Math.abs(a - b) <= SHARED_CLOCK;
}

/*
 * A role's cue and the film second it must fall on.
 */
interface ICue {
  /*
   * The event's name.
   */
  name: string;

  /*
   * Its film second.
   */
  seconds: number;
}

const SHARED_CLOCK: number = 1e-9;
