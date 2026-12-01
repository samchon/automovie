import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanActionKey,
  AutoMovieMotionHumanScheduledInstant,
  IAutoMovieIntent,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionTarget,
  IAutoMovieResolvedBone,
  IAutoMovieScheduleEntry,
} from "@automovie/interface";

import { humanFrameScope } from "../../authoring/internal/humanFrameScope";
import { retimeHumanPart } from "../../compose/prepared/retimeHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { poseBones } from "../../posture/internal/poseBones";
import { HumanSkill } from "../../skill/internal/HumanSkill";
import { HumanForce } from "./HumanForce";
import { prepareHumanAheadDemands } from "./prepareHumanAheadDemands";
import { readHumanAheadCut } from "./readHumanAheadCut";
import { HumanPerformanceAim } from "./HumanPerformanceAim";
import { HumanPerformanceJoint } from "./HumanPerformanceJoint";
import { HumanPerformanceLayers } from "./HumanPerformanceLayers";
import { HumanPerformanceMeeting } from "./HumanPerformanceMeeting";
import { HumanPerformancePlaceAction } from "./HumanPerformancePlaceAction";
import { HumanPerformancePlaceCue } from "./HumanPerformancePlaceCue";
import { HumanPerformancePlacePerformer } from "./HumanPerformancePlacePerformer";
import { HumanPerformancePlaceProp } from "./HumanPerformancePlaceProp";
import { HumanPerformanceRead } from "./HumanPerformanceRead";
import { HumanPerformanceStyle } from "./HumanPerformanceStyle";
import { findHumanPerson } from "./findHumanPerson";

/*
 * What one placed intent prepares from: its performer's entry state and the
 * performance's readers, each a closure over data alone.
 */
export function prepareHumanContext(
  self: IAutoMovieMotionHumanPerformanceState,
  props: prepareHumanContext.IProps,
): prepareHumanContext.IResult {
  const { intent, person, playing, params, entry, start, previous, over } = props;
  const name: AutoMovieMotionHumanActionKey = intent.capability;
  const family: AutoMovieMotionHumanActionKey = row.motion.family ?? name;
  const body: IAutoMovieMotionHumanBody = person.performer.body;
  const instance: number = [...person.segments, ...person.overlays].filter(
    (segment: IAutoMovieMotionHumanSegment): boolean =>
      segment.id === (intent.anchor ?? name),
  ).length;
  const entered: ReturnType<typeof poseBones.read> = poseBones.read(
    body,
    entry.pose,
  );
  const meetings: ReadonlyMap<string, number> = waiting(self, intent.subject);
  function ownBones(
    requested?: ReadonlySet<AutoMovieHumanoidBone>,
  ): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
    return entered.map(requested);
  }
  function named(id: string, otherwise: string): string {
    return (
      Object.entries(params).find(
        ([, value]: [string, unknown]): boolean => value === id,
      )?.[0] ?? otherwise
    );
  }
  const own: IAutoMovieMotionHumanActionContext = {
    subject: intent.subject,
    body,
    params,
    skill: HumanPerformanceStyle.skill(person.performer, name, person.skill),
    ...(person.performer.style?.seed === undefined
      ? {}
      : { styleSeed: person.performer.style.seed }),
    ...(person.performer.attributes === undefined
      ? {}
      : { attributes: person.performer.attributes }),
    ...(playing.discipline === undefined
      ? {}
      : { discipline: playing.discipline }),
    entry,
    start,
    ...(over && previous !== undefined
      ? { beneath: [beneath(previous, start)] }
      : {}),
    instant: (at: AutoMovieMotionHumanScheduledInstant): number =>
      HumanPerformanceLayers.instant(self, at, props.entries),
    aim: (
      target: IAutoMovieMotionTarget,
      seconds: number,
    ): ReturnType<typeof HumanPerformanceAim.aim> =>
      HumanPerformanceAim.aim(
        self,
        target,
        seconds,
        HumanPerformanceAim.frame(body, entry.posture, ownBones, intent.subject),
        meetings,
      ),
    forces: (from: number, to: number): readonly IAutoMovieMotionHumanForce[] =>
      HumanForce.within(self.forces, intent.subject, start + from, start + to),
    random: (channel: string): ReturnType<typeof HumanSkill.stream> =>
      HumanSkill.stream(
        person.skill,
        intent.subject,
        intent.anchor ?? name,
        instance,
        channel,
      ),
    series: (
      channel: string,
    ): IAutoMovieMotionHumanActionContext.ISeries => ({
      random: HumanSkill.series(
        person.skill,
        intent.subject,
        intent.anchor ?? name,
        channel,
      ),
      index: instance,
    }),
    cue: HumanPerformancePlaceCue(self, named),
    obstacles: (): readonly IAutoMovieMotionHumanObstacle[] => self.obstacles,
    performer: HumanPerformancePlacePerformer(
      self,
      intent.subject,
      ownBones,
      meetings,
      named,
    ),
    prop: HumanPerformancePlaceProp(
      self,
      intent.subject,
      named,
      playing.catching,
    ),
    meeting: HumanPerformanceMeeting.reader(
      self,
      intent.subject,
      body,
      entry,
      start,
      name,
    ),
    timing: HumanPerformanceJoint.reader(self, intent.subject, start),
    action: HumanPerformancePlaceAction(self, named),
  };
  const cut: IAutoMovieMotionHumanActionContext.ICut | undefined = over
    ? undefined
    : readHumanAheadCut(self, intent, person.segments.length);
  return {
    ...own,
    ...(over
      ? {}
      : {
          demands: prepareHumanAheadDemands(
            self,
            intent.subject,
            person.segments.length,
          ),
        }),
    ...(cut === undefined ? {} : { cut }),
    entity: (id: string): IAutoMovieMotionEntityReader =>
      entity(self, playing, own, id),
  };
}

export namespace prepareHumanContext {
  /* What a context is built from. */
  export interface IProps {
    /* The intent placed. */
    intent: IAutoMovieIntent;

    /* Its performer. */
    person: IAutoMovieMotionHumanSegment.IPerson;

    /* Its playing. */
    playing: IAutoMovieMotionHumanPlaying;

    /* Its resolved parameters. */
    params: object;

    /* The state it enters from. */
    entry: IAutoMovieMotionHumanEntryState;

    /* The film second of its time zero. */
    start: number;

    /* The schedule placed so far. */
    entries: readonly IAutoMovieScheduleEntry[];

    /* The action it follows, or rides. */
    previous: IAutoMovieMotionHumanSegment | undefined;

    /* Whether it rides that action. */
    over: boolean;
  }

  /* The context. */
  export type IResult = IAutoMovieMotionHumanActionContext;
}

/*
 * The partners of an open group whose part still waits, each with the end of
 * their placed actions, past which their last placed pose is read held.
 */
function waiting(
  self: IAutoMovieMotionHumanPerformanceState,
  subject: string,
): ReadonlyMap<string, number> {
  return new Map(
    self.people.flatMap(({ performer: { subject: other } }): [string, number][] => {
      if (other === subject || self.meeting?.(other) === undefined) return [];
      const placed: readonly IAutoMovieMotionHumanSegment[] =
        HumanPerformanceRead.person(self, other).segments;
      return (findHumanPerson(self, other)?.intended.length ?? 0) > placed.length
        ? [[other, placed.at(-1)?.end ?? 0]]
        : [];
    }),
  );
}

/*
 * The carrier's motion on the overlay's own seconds.
 */
function beneath(
  carrier: IAutoMovieMotionHumanSegment,
  start: number,
): IAutoMovieMotionHumanPreparedPart {
  return {
    ...carrier.motion,
    tracks: retimeHumanPart(
      { ...carrier.motion, forces: [] },
      {
        offset: carrier.start - start,
        scale: 1,
        from: carrier.motion.duration,
        to: carrier.motion.duration,
      },
    ).tracks,
  };
}

/*
 * A planned entity's own reader, which the playing must declare it reads; any
 * other entity as the engine's frame reader takes it.
 */
function entity(
  self: IAutoMovieMotionHumanPerformanceState,
  playing: IAutoMovieMotionHumanPlaying,
  context: IAutoMovieMotionHumanActionContext,
  id: string,
): IAutoMovieMotionEntityReader {
  const planned: IAutoMovieMotionEntityReader | undefined =
    self.entities.get(id);
  if (planned === undefined) return humanFrameScope(context).reader(id);
  if (playing.reads !== undefined && !playing.reads.includes(id))
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "reads",
      value: id,
      feasible: { kind: "alternatives", values: [...playing.reads] },
      reason: `the template reads the entity "${id}" without declaring it`,
      fix: "name the entity in the playing's reads, so the performance plans it first",
    });
  return planned;
}
