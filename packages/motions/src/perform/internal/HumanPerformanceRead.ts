import {
  AutoMovieEngineAffordanceArticulation,
  AutoMovieEngineBoneIndex,
  AutoMovieEngineBoneNames,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieAffordance,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanMeasureFailure,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceHold,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionPreparationSuccess,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuditGround } from "../../audit/internal/AutoMovieMotionHumanAuditGround";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { contactWindowSocket } from "../../law/internal/contactWindowSocket";
import {
  prepareHumanGroundClearance,
} from "../../law/internal/prepareHumanGroundClearance";
import { prepareHumanGroundFrame } from "../../law/internal/prepareHumanGroundFrame";
import { HumanHand } from "../../posture/internal/HumanHand";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { HumanPerformanceHold } from "./HumanPerformanceHold";
import { HumanPerformanceTether } from "./HumanPerformanceTether";
import { HumanPropHold } from "./HumanPropHold";
import type { IHumanFrame } from "./IHumanFrame";
import { findHumanPerson, findHumanPersonSlot } from "./findHumanPerson";
import { findHumanProp, findHumanPropSlot } from "./findHumanProp";
import { preparePlaceDemandedHumanPerformer } from "./preparePlaceDemandedHumanPerformer";
import {
  prepareReadHumanBones,
  prepareReadHumanFrame,
  prepareReadHumanPosition,
  prepareReadSettledHumanPose,
} from "./prepareReadHumanFrame";
import { refuseHumanMissing } from "./refuseHumanMissing";

/*
 * What a performance is read by: a person's pose, posture and bones, a prop's
 * frame and the hands that hold it, the placed actions, a person's root on the
 * floor plan, and the refusals for what is missing.
 */
export namespace HumanPerformanceRead {
  /** Bind display demands to direct performer, prop and bone ordinals. */
  export function prepareDisplay(
    self: IAutoMovieMotionHumanPerformanceState,
    end: number,
    demand: IAutoMovieMotionHumanPerformance.IDisplayDemand,
    show: (subject: string) => Show | undefined,
  ):
    | IAutoMovieMotionPreparationSuccess<IAutoMovieMotionHumanPerformance.IDisplayReader>
    | IAutoMovieMotionHumanMeasureFailure {
    try {
      return {
        success: true,
        value: prepareDisplayBatch(self, end, demand, show),
      };
    } catch (error) {
      if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
      const { kind, axis, value, feasible, reason, fix }: IAutoMovieMotionHumanRefusal = error;
      return { success: false, kind, axis, value, feasible, reason, fix };
    }
  }

  /* A resolved performer and the display every demand on them reads. */
  export function preparePerformer(
    self: IAutoMovieMotionHumanPerformanceState,
    person: IAutoMovieMotionHumanSegment.IPerson,
    axis: AvailableAxis,
    met: number | undefined,
    own?: IAutoMovieMotionHumanPerformerReader["prepareBones"],
  ): IAutoMovieMotionHumanPerformerReader {
    const { body }: IAutoMovieMotionHumanPerformer = person.performer;
    const frame: Frame = prepareAvailableFrame(self, person, axis, met);
    return {
      body,
      prepareBones:
        own ??
        ((requested?: readonly AutoMovieHumanoidBone[]) =>
          preparePlacedBones(body, frame, requested)),
      root: prepareFrameRoot(frame),
      posture: (t: number): IAutoMovieMotionHumanPosture => frame(t).posture,
    };
  }

  /*
   * A person's one evaluated frame at a film second, which every reader of that
   * person and second takes.
   */
  export function prepareFrame(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
  ): (t: number) => IHumanFrame {
    const person: IAutoMovieMotionHumanSegment.IPerson | undefined =
      findHumanPerson(self, subject);
    return person === undefined
      ? prepareMissing(self, subject)
      : prepareReadHumanFrame(person);
  }

  /*
   * A person's displayed canonical pose at a film second.
   * Parameter subject: The person.
   * Returns: The reader of the pose.
   */
  export function preparePose(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
    settled: boolean = false,
  ): (t: number) => IAutoMoviePose {
    const person: IAutoMovieMotionHumanSegment.IPerson | undefined =
      findHumanPerson(self, subject);
    return person === undefined
      ? prepareMissing(self, subject)
      : settled
        ? prepareReadSettledHumanPose(person)
        : preparePoseOf(person);
  }

  /** Prepare the displayed pose of an already resolved performer. */
  export function preparePoseOf(
    person: IAutoMovieMotionHumanSegment.IPerson,
  ): (t: number) => IAutoMoviePose {
    const frame: Frame = prepareReadHumanFrame(person);
    return (t: number): IAutoMoviePose => frame(t).pose;
  }

  /*
   * A person's active posture at a film second, before layers: the posture the
   * active action writes, or the standing posture before the first.
   * Parameter subject: The person.
   * Parameter axis: For a law's read of another performer, the refusal's axis: the
   * read is cleared, and a person not placed yet placed first.
   * Parameter met: The person's meeting instant the reading action recorded when it
   * was placed, if they share a parallel group.
   * Returns: The reader of the posture on the channels given, all when absent.
   */
  export function preparePosture(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
    axis?: PostureAxis,
    met?: number,
  ): (
    t: number,
    channels?: readonly AutoMovieMotionHumanChannel[],
  ) => IAutoMovieMotionHumanPosture {
    const person: IAutoMovieMotionHumanSegment.IPerson | undefined =
      findHumanPerson(self, subject);
    if (person === undefined) return prepareMissing(self, subject);
    const frame: Frame = prepareAvailableFrame(self, person, axis, met);
    return (
      t: number,
      channels?: readonly AutoMovieMotionHumanChannel[],
    ): IAutoMovieMotionHumanPosture => frame(t, channels).posture;
  }

  /*
   * A person's world bones at a film second.
   * Parameter subject: The person.
   * Parameter requested: The bones asked for; every bone when absent.
   * Parameter axis: For a law's read of another performer, the refusal's axis: the
   * read is cleared, and a person not placed yet placed first, as a root or
   * posture read is.
   * Parameter met: The person's meeting instant the reading action recorded when it
   * was placed, if they share a parallel group.
   * Returns: The reader of resolved bones by rig bone.
   */
  export function prepareBones(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
    requested?: readonly AutoMovieHumanoidBone[],
    axis?: BonesAxis,
    met?: number,
  ): (t: number) => IAutoMovieResolvedBones {
    const person: IAutoMovieMotionHumanSegment.IPerson | undefined =
      findHumanPerson(self, subject);
    if (person === undefined) return prepareMissing(self, subject);
    // A law's read of another performer is cleared as a root or posture read
    // is (`prepareAvailable`), so a person not placed yet is never read standing
    // at their first pose.
    return preparePlacedBones(
      person.performer.body,
      prepareAvailableFrame(self, person, axis, met),
      requested,
    );
  }

  /*
   * A prop's world frame at a film second: its rest frame, or the bone it is
   * worn on, until a hand grips it, then carried by the gripping hand with the
   * offset it had when the grip closed, and left where the last grip released
   * it. A worn span is a grip by a bone: from the film's start for a prop
   * declared worn, from the instant an action puts it on
   * (`IHumanActionPlan.wears`), each to the next grip that takes it off; a prop
   * initially mounted or placed by an action (`IHumanActionPlan.mounts`) rides
   * the other prop's posed socket in the same way.
   *
   * A grip is any action's contact window of kind `grip` on a hand whose
   * support is this prop. The hand's grip socket rides the hand bone, so the
   * prop is a child of the hand while held: the rigid coupling of the engine's
   * `IAutoMovieAttachment`, a bone plus an offset, with the offset captured at
   * the grip's start instead of authored. When grips overlap (a handover), the
   * one that closed last carries the prop, unless it is the other hand of the
   * performer already carrying it, which only steadies it (a camera held in
   * both hands). Two hands that close on it at the same instant take it
   * together: the prop is one rigid thing between the two fists, each grip
   * socket keeping its place on it (`HumanPropHold`; a sled pushed by its two
   * handles). A hold an action leaves (`IHumanActionPlan.holds`) is a grip
   * lasting until a later action takes that hand over. Released props stay
   * where the last grip to end released them; falling is the physics layer's. A
   * line running to the prop from another (`IAutoMovieMotionHumanProp.tethers`)
   * holds it within the line's length while no hand or wear carries it.
   *
   * A grip carries the prop only after it closes: at its first second the prop
   * is where it was, which is where the offset the grip keeps puts it then. The
   * offset is read off the hand at that second, whose pose may be an action
   * reading the prop; read there by the closing grip, the frame would wait on
   * itself.
   *
   * A performer reading a prop they carry themselves (`own`) reads it on their
   * own body as the read gives it (an action's, as it entered the action), as a
   * performer reads their own region: their displayed bones at that second are
   * the posture still being solved, and through the hand that carries the prop
   * they read the action reading it (a reload pressing the magazine of the gun
   * the other hand holds).
   * Parameter subject: The prop.
   * Returns: The reader of its frame at a film second, with the performer
   * reading the prop and their own bones, for a prop they may carry.
   */
  export function prepareProp(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
  ): (
    t: number,
    own?: IAutoMovieMotionHumanPerformanceHold.IPropOwn,
  ) => IAutoMovieRigidTransform {
    const display:
      | IAutoMovieMotionHumanPerformanceState.IPropDisplay
      | undefined = findHumanProp(self, subject)?.display;
    if (display === undefined)
      return HumanPerformanceHold.prepareProp(self, subject);
    display.refuse?.();
    return display.frame;
  }

  /* Bind a declared prop's frame to the lines that can pull it. */
  export function preparePropDisplay(
    self: IAutoMovieMotionHumanPerformanceState,
    state: IAutoMovieMotionHumanPerformanceState.IPropState,
  ): IAutoMovieMotionHumanPerformanceState.IPropDisplay {
    const tied: ReturnType<typeof HumanPerformanceTether.preparePull> =
      HumanPerformanceTether.preparePull(self, state);
    if (tied.refuse !== undefined)
      return { frame: tied.refuse, refuse: tied.refuse };
    return {
      frame: (t, own, path, carrierBones): IAutoMovieRigidTransform => {
        const visits = path ?? [];
        return tied.apply(
          t,
          state.frame(t, own, visits, carrierBones),
          own,
          visits,
        );
      },
    };
  }

  /*
   * A person's placed actions, in order.
   * Parameter subject: The person.
   * Returns: The segments.
   */
  export function segments(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
  ): readonly IAutoMovieMotionHumanSegment[] {
    return HumanPerformanceRead.person(self, subject).segments;
  }

  /*
   * The actions a person performs over their placed actions, in placement
   * order: each rides a carrier and takes only its claimed channels.
   * Parameter subject: The person.
   * Returns: The overlays.
   */
  export function overlays(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
  ): readonly IAutoMovieMotionHumanSegment.IOverlay[] {
    return HumanPerformanceRead.person(self, subject).overlays;
  }

  /*
   * A hand's grip-socket point with the hand bone's world rotation.
   */
  export function prepareHand(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
    side: AutoMovieHumanSide,
  ): NonNullable<IAutoMovieMotionHumanPerformanceState.IGrip["hand"]> {
    const person: IAutoMovieMotionHumanSegment.IPerson | undefined =
      findHumanPerson(self, subject);
    if (person === undefined) return prepareMissing(self, subject);
    const { body }: IAutoMovieMotionHumanPerformer = person.performer;
    const { gripLeft, gripRight } = body.surfaces.sockets;
    const bones: (t: number) => IAutoMovieResolvedBones = preparePlacedBones(
      body,
      prepareReadHumanFrame(person),
      [(side === "left" ? gripLeft : gripRight).bone],
    );
    const attachment: ReturnType<typeof HumanPropHold.bindFrame> =
      HumanPropHold.bindFrame(body, { side });
    return (t, carrierBones): IAutoMovieRigidTransform =>
      attachment.frame(
        carrierBones?.(t, subject, attachment.index) ?? bones(t),
      );
  }

  /*
   * Where a person's placed actions put their root at a film second, for a law
   * that plans from another person's path.
   *
   * While the schedule is being placed the path is known only up to the
   * person's last placed action. A second beyond it is refused when the
   * composition still holds actions of theirs to place, because the answer
   * would change once they are placed; with none left, the person stays where
   * the last action put them. A partner of the reading action's own parallel
   * group is read no later than the instant (`met`) the action recorded when it
   * was placed: the end of the partner's placed actions, where their part still
   * waited.
   */
  export function prepareRoot(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
    axis: RootAxis,
    met?: number,
  ): (t: number) => IAutoMovieMotionHumanActionContext.IRoot {
    const person: IAutoMovieMotionHumanSegment.IPerson | undefined =
      findHumanPerson(self, subject);
    if (person === undefined) return prepareMissing(self, subject);
    return prepareFrameRoot(prepareAvailableFrame(self, person, axis, met));
  }

  /*
   * The film second a law reads another performer at: the asked one, or, for a
   * performer of the reader's own parallel group while an action is timed, no
   * later than the end of their placed actions when the reading action was
   * placed, where their part still waited; refused where the performer is not
   * known there.
   * Parameter subject: The performer read.
   * Parameter axis: The reader of the refusal's axis.
   * Parameter met: The performer's meeting instant the reader recorded when it was
   * placed, if it shares a parallel group with them.
   * Returns: The reader, at a film second, of the second to read the performer
   * at.
   * When where the performer is at that second is not
   * known yet.
   */
  export function prepareWhen(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
    axis: WhenAxis,
    met?: number,
  ): (t: number) => number {
    const person: IAutoMovieMotionHumanSegment.IPerson | undefined =
      findHumanPerson(self, subject);
    return person === undefined
      ? prepareMissing(self, subject)
      : prepareAvailable(self, person, axis, met);
  }

  /*
   * A person by subject, or a refusal listing the available performers.
   */
  export function person(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
  ): IAutoMovieMotionHumanSegment.IPerson {
    const person: IAutoMovieMotionHumanSegment.IPerson | undefined =
      findHumanPerson(self, subject);
    if (person === undefined) throw missing(self, subject);
    return person;
  }

  /*
   * Read the same raw root for projectile broad-phase rejection.
   */
  export function prepareProjectileRoot(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
  ): (t: number) => IAutoMovieMotionHumanPosture["root"] {
    const person: IAutoMovieMotionHumanSegment.IPerson | undefined =
      findHumanPerson(self, subject);
    return person === undefined
      ? prepareMissing(self, subject)
      : prepareReadHumanPosition(person);
  }

  /*
   * A reader of a person the performance declares none under, refused where it
   * is read.
   */
  export function prepareMissing(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
  ): () => never {
    return (): never => {
      throw missing(self, subject);
    };
  }

  /*
   * The refusal of a person the performance declares none under, listing the
   * available performers.
   */
  function missing(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
  ): ReturnType<typeof refuseHumanMissing> {
    return refuseHumanMissing("performer", subject, [
      ...self.people.map(({ performer }): string => performer.subject),
    ]);
  }

  /*
   * Apply the original unresolved-future refusal without evaluating a raw
   * posture: the second the person is read at, the asked one, or no later than
   * the recorded end of a waiting partner's placed actions.
   */
  function prepareAvailable(
    self: IAutoMovieMotionHumanPerformanceState,
    person: IAutoMovieMotionHumanSegment.IPerson,
    axis: AvailableAxis,
    met: number | undefined,
  ): (t: number) => number {
    const { subject }: IAutoMovieMotionHumanPerformer = person.performer;
    const place: ReturnType<typeof preparePlaceDemandedHumanPerformer> =
      preparePlaceDemandedHumanPerformer(self, person, subject, axis);
    return (t: number): number => {
      // A person whose part still waits is placed first where the read needs
      // it, holding their placed pose up to that part's start
      // (`placeDemandedHumanPerformer`), a partner of the reader's own group as
      // much as a person of another. Only a partner whose part cannot be
      // placed before this read, because it is itself waiting on the reader (a
      // cycle of reads), is read no later than the end of their placed actions
      // (`met`, recorded when the reader was placed, or the end of what has
      // been placed since). Once the partner's own actions are all placed, a
      // lazy read (the contact resolution's, the display's) reads them live: a
      // coupling rides its partner frame by frame, and it reads what the
      // reader was planned against.
      const meeting: boolean =
        met !== undefined &&
        person.intended.length > person.segments.length;
      const held: boolean = place(t, meeting);
      const last: IAutoMovieMotionHumanSegment | undefined =
        person.segments.at(-1);
      const waits: boolean =
        person.intended.length > person.segments.length;
      const time: number =
        meeting && waits ? Math.min(t, Math.max(met!, last?.end ?? 0)) : t;
      const left: number =
        person.intended.length - person.segments.length;
      const known: number = Math.max(
        last?.end ?? 0,
        self.horizon?.(subject) ?? -Infinity,
      );
      if (!held && self.resolving && left > 0 && time > known + 1e-9)
        throw new AutoMovieMotionHumanRefusal({
          kind: "participant",
          axis: axis(),
          value: subject,
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: Math.floor((last?.end ?? 0) * 1000) / 1000,
            unit: "s",
          },
          reason: `where ${subject} is at ${t.toFixed(2)} s is not known yet: ${
            last === undefined
              ? "none of their actions is placed"
              : `their placed actions end at ${last.end.toFixed(2)} s with ${last.name}`
          }, and ${left} more of theirs come later in the composition`,
          fix: `compose ${subject}'s actions before this one: put their chain first in the parallel group, or join both chains with a mutual action`,
        });
      return time;
    };
  }

  /* The displayed frame after any placement a time read demands. */
  function prepareAvailableFrame(
    self: IAutoMovieMotionHumanPerformanceState,
    person: IAutoMovieMotionHumanSegment.IPerson,
    axis?: AvailableAxis,
    met?: number,
  ): Frame {
    const frame: Frame = prepareReadHumanFrame(person);
    if (axis === undefined) return frame;
    const cleared: (t: number) => number = prepareAvailable(
      self,
      person,
      axis,
      met,
    );
    return (t, channels): IHumanFrame => frame(cleared(t), channels);
  }

  /* The root and yaw from a displayed frame's root channel. */
  function prepareFrameRoot(
    frame: Frame,
  ): (t: number) => IAutoMovieMotionHumanActionContext.IRoot {
    const channels: readonly AutoMovieMotionHumanChannel[] = ["root"];
    return (t: number): IAutoMovieMotionHumanActionContext.IRoot => {
      const { posture }: IHumanFrame = frame(t, channels);
      return { position: posture.root, yaw: posture.yaw };
    };
  }

  /*
   * Fresh demanded bones of an already resolved person's displayed pose
   * (`HumanSegmentShown.bones`); never stores a bone map.
   */
  function preparePlacedBones(
    body: IAutoMovieMotionHumanBody,
    frame: Frame,
    requested?: readonly AutoMovieHumanoidBone[],
  ): (t: number) => IAutoMovieResolvedBones {
    const bones: IHumanPoseBones = preparePoseBones(body, requested);
    return (t: number): IAutoMovieResolvedBones => bones(frame(t).pose);
  }
}

/* A displayed frame and its optional motion channel demand. */
type Frame = (
  t: number,
  channels?: readonly AutoMovieMotionHumanChannel[],
) => IHumanFrame;

/*
 * The reader of a refusal's axis, read only when the read is refused.
 */
type AvailableAxis = () => string;

/*
 * The reader of a refusal's axis, read only when the read is refused.
 */
type WhenAxis = () => string;

/*
 * The reader of a refusal's axis, read only when the read is refused.
 */
type RootAxis = () => string;

/*
 * The reader of a refusal's axis, read only when the read is refused.
 */
type BonesAxis = () => string;

/*
 * The reader of a refusal's axis, read only when the read is refused.
 */
type PostureAxis = () => string;

type Show = (time: number, pose: IAutoMoviePose) => IAutoMoviePose;
type Person = IAutoMovieMotionHumanSegment.IPerson;
type Prop = IAutoMovieMotionHumanPerformanceState.IPropState;
type CarrierBones = IAutoMovieMotionHumanPerformanceState.ICarrierBones;
type Hand = IAutoMovieMotionHumanPerformance.IHandSurfaceDemand;
type PlacedContact = IAutoMovieMotionHumanPerformance.IPlacedContact;
type ContactPoint = IAutoMovieMotionHumanPerformance.IContactPoint;
type DisplayedFrame = IAutoMovieMotionHumanPerformance.IDisplayedFrame;
type DisplayedProp = IAutoMovieMotionHumanPerformance.IDisplayedProp;
type DisplayedContact = IAutoMovieMotionHumanPerformance.IDisplayedContact;
type ContactEvent = IAutoMovieMotionHumanPerformance.IContactEvent;

interface IDisplayGroup<Row> {
  readonly rows: Row[];
  readonly positions: number[];
}

interface IPersonDemand {
  readonly person: Person;
  readonly world: AutoMovieHumanoidBone[];
  carrierBones?: Set<AutoMovieHumanoidBone>;
  pose: boolean;
  posture: boolean;
  all: boolean;
  bones?: AutoMovieHumanoidBone[];
  hands?: readonly Hand[];
  contacts: boolean;
}

interface IPropDemand {
  readonly state: Prop;
  readonly siteIds: string[];
  readonly sites: ISiteReader[];
  frame: boolean;
  travel: boolean;
  requestedSites?: readonly number[];
}

interface IPersonSample {
  frame?: IHumanFrame;
  readonly pose?: IAutoMoviePose;
  readonly bones?: IAutoMovieResolvedBones;
  carrierBones?: IAutoMovieResolvedBones[];
}

interface IPropSample {
  readonly frame?: IAutoMovieRigidTransform;
  readonly state?: readonly number[];
  readonly sites: readonly ISiteSample[];
  readonly hasContactFrame: boolean;
}

interface ISiteSample {
  readonly frame: IAutoMovieRigidTransform;
  readonly geometry: ContactPoint["geometry"];
}

interface ISiteReader {
  readonly needsTravel: boolean;
  early(
    time: number,
    frame: IAutoMovieRigidTransform,
    travel: Readonly<Record<string, number>> | undefined,
  ): ISiteSample | undefined;
  material(
    frame: IAutoMovieRigidTransform,
    sites: readonly IAutoMovieAffordance[] | undefined,
  ): ISiteSample;
}

interface IBoundContact {
  readonly window: PlacedContact;
  readonly person: number;
  readonly supportPerson: number;
  readonly supportProp: number;
  readonly supportSite?: number;
  readonly effector: (bones: IAutoMovieResolvedBones) => ContactPoint;
  readonly support: (sample: IDisplaySample) => ISupportSample;
}

interface ISupportSample {
  readonly point: ContactPoint;
  readonly frame?: IAutoMovieRigidTransform;
}

interface IDisplaySample {
  readonly people: readonly (IPersonSample | undefined)[];
  readonly props: readonly (IPropSample | undefined)[];
}

/** Group fixed request positions by their key while retaining first-use order. */
function groupDisplayRows<Row>(
  rows: readonly Row[],
  key: (row: Row) => string,
): IDisplayGroup<Row>[] {
  const ranked = rows.map((row, position) => ({
    row,
    position,
    key: key(row),
  }));
  ranked.sort((a, b): number => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  const groups: IDisplayGroup<Row>[] = [];
  let preceding: string | undefined;
  for (const { row, position, key: current } of ranked) {
    if (current !== preceding) groups.push({ rows: [], positions: [] });
    const group: IDisplayGroup<Row> = groups.at(-1)!;
    group.rows.push(row);
    group.positions.push(position);
    preceding = current;
  }
  return groups.sort((a, b): number => a.positions[0]! - b.positions[0]!);
}

function prepareDisplayBatch(
  self: IAutoMovieMotionHumanPerformanceState,
  end: number,
  demand: IAutoMovieMotionHumanPerformance.IDisplayDemand,
  show: (subject: string) => Show | undefined,
): IAutoMovieMotionHumanPerformance.IDisplayReader {
  const people: (IPersonDemand | undefined)[] = Array.from(
    self.people,
    (): undefined => undefined,
  );
  const props: (IPropDemand | undefined)[] = Array.from(
    self.props,
    (): undefined => undefined,
  );
  const personSlots: number[] = [];
  const propSlots: number[] = [];
  const carriers: Map<string, number> = new Map();
  function personAt(index: number): IPersonDemand {
    const registered: IPersonDemand | undefined = people[index];
    if (registered !== undefined) return registered;
    const bound: IPersonDemand = {
      person: self.people[index]!,
      world: [],
      pose: false,
      posture: false,
      all: false,
      contacts: false,
    };
    people[index] = bound;
    return bound;
  }
  function propAt(index: number): IPropDemand {
    const registered: IPropDemand | undefined = props[index];
    if (registered !== undefined) return registered;
    const bound: IPropDemand = {
      state: self.props[index]!,
      siteIds: [],
      sites: [],
      frame: false,
      travel: false,
    };
    props[index] = bound;
    return bound;
  }
  for (const { rows, positions } of groupDisplayRows(
    demand.people ?? [],
    (row) => row.subject,
  )) {
    const subject: string = rows[0]!.subject;
    const index: number = findHumanPersonSlot(self, subject);
    if (index < 0)
      throw refuseHumanMissing(
        "performer",
        subject,
        self.people.map((p) => p.performer.subject),
      );
    const person: IPersonDemand = personAt(index);
    const hands: Hand[] = [];
    let handRequested: boolean = false;
    for (const row of rows) {
      person.pose ||= row.pose === true;
      person.posture ||= row.posture === true;
      person.contacts ||= row.contacts === true;
      if (row.bones === "all") person.all = true;
      else if (row.bones !== undefined) {
        person.bones = [...(person.bones ?? []), ...row.bones];
      }
      if (row.handSurfaces !== undefined) {
        handRequested = true;
        hands.push(...row.handSurfaces);
      }
    }
    if (handRequested)
      person.hands = groupDisplayRows(
        hands,
        (hand) => `${hand.side}:${hand.surface}`,
      ).map(({ rows }) => rows[0]!);
    for (const position of positions) personSlots[position] = index;
  }
  for (const { rows, positions } of groupDisplayRows(
    demand.props ?? [],
    (row) => row.subject,
  )) {
    const subject: string = rows[0]!.subject;
    const index: number = findHumanPropSlot(self, subject);
    if (index < 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "prop",
        value: subject,
        feasible: {
          kind: "alternatives",
          values: self.props.map((p) => p.prop.subject),
        },
        reason: `the performance has no prop named ${subject}`,
        fix: "name one of the performance's props",
      });
    const prop: IPropDemand = propAt(index);
    const sites: string[] = [];
    let siteRequested: boolean = false;
    for (const row of rows) {
      prop.frame ||= row.frame === true;
      prop.travel ||= row.state === true;
      if (row.sites !== undefined) {
        siteRequested = true;
        sites.push(...row.sites);
      }
    }
    if (prop.frame) admitDisplayPropFrame(prop.state);
    if (siteRequested)
      prop.requestedSites = groupDisplayRows(sites, (id) => id).map(
        ({ rows }) => {
          const id: string = rows[0]!;
          const slot: number = bindDisplaySite(prop, id);
          if (slot < 0)
            throw new AutoMovieMotionHumanRefusal({
              kind: "affordance",
              axis: "point",
              value: id,
              reason: `the prop ${subject} names no point ${id}`,
              fix: "name one of the prop's own points",
            });
          admitDisplayPropFrame(prop.state);
          return slot;
        },
      );
    if (
      (prop.frame || (prop.requestedSites?.length ?? 0) > 0) &&
      prop.state.prop.motion === undefined
    ) {
      for (const grip of prop.state.grips ?? []) {
        let carrier: number | undefined = carriers.get(grip.subject);
        if (carrier === undefined) {
          carrier = findHumanPersonSlot(self, grip.subject);
          carriers.set(grip.subject, carrier);
        }
        if (carrier < 0) continue;
        const person: IPersonDemand = personAt(carrier);
        const { gripLeft, gripRight } =
          person.person.performer.body.surfaces.sockets;
        (person.carrierBones ??= new Set()).add(
          grip.bone ?? (grip.side === "left" ? gripLeft : gripRight).bone,
        );
      }
    }
    for (const position of positions) propSlots[position] = index;
  }
  const contactIds: readonly PlacedContact[] = people.some(
    (p) => p?.contacts === true,
  )
    ? prepareDisplayContacts(self.people, self.groupContacts)
    : [];
  const contacts: IBoundContact[] = [];
  for (const window of contactIds) {
    const person: number = findHumanPersonSlot(self, window.subject);
    const owner: IPersonDemand | undefined = people[person];
    if (owner?.contacts !== true) continue;
    const effector = prepareDisplayEffector(owner, window.contact);
    const declared = window.contact.support;
    if (declared.kind === "person") {
      const supporting: number = findHumanPersonSlot(self, declared.subject);
      if (supporting < 0)
        contacts.push({
          window,
          person,
          effector,
          supportPerson: -1,
          supportProp: -1,
          support: (): ISupportSample => ({
            point: unavailable("missingSubject"),
          }),
        });
      else {
        const support = preparePersonSupport(personAt(supporting), declared);
        contacts.push({
          window,
          person,
          effector,
          supportPerson: supporting,
          supportProp: -1,
          support: (sample) => support(sample.people[supporting]?.bones ?? []),
        });
      }
    } else if (declared.kind === "prop") {
      const supporting: number = findHumanPropSlot(self, declared.subject);
      const prop: IPropDemand | undefined =
        supporting < 0 ? undefined : propAt(supporting);
      const slot: number =
        prop === undefined || declared.point === undefined
          ? -1
          : bindDisplaySite(prop, declared.point);
      const reason =
        prop === undefined
          ? "missingSubject"
          : declared.point !== undefined && slot < 0
            ? "missingSite"
            : undefined;
      contacts.push({
        window,
        person,
        effector,
        supportPerson: -1,
        supportProp: reason === undefined ? supporting : -1,
        ...(slot < 0 ? {} : { supportSite: slot }),
        support:
          reason !== undefined
            ? (): ISupportSample => ({ point: unavailable(reason) })
            : (sample) => {
                const current: IPropSample = sample.props[supporting]!;
                if (!current.hasContactFrame)
                  return { point: unavailable("unsupportedGeometry") };
                const site: ISiteSample | undefined = current.sites[slot];
                const frame: IAutoMovieRigidTransform =
                  site === undefined ? current.frame! : site.frame;
                return {
                  frame,
                  point:
                    window.contact.material !== undefined
                      ? materialPoint(window.contact.material, frame)
                      : site !== undefined
                        ? { geometry: site.geometry }
                        : unavailable("unresolvedAnchor"),
                };
              },
      });
    } else {
      const frame: IAutoMovieRigidTransform = prepareHumanGroundFrame(declared);
      const support: ISupportSample = {
        frame,
        point:
          window.contact.material === undefined
            ? unavailable("unresolvedAnchor")
            : materialPoint(window.contact.material, frame),
      };
      contacts.push({
        window,
        person,
        effector,
        supportPerson: -1,
        supportProp: -1,
        support: (): ISupportSample => support,
      });
    }
  }
  const readPeople = people.map((person) =>
    person === undefined ? undefined : prepareDisplayPerson(person, show),
  );
  const readProps = props.map((prop) =>
    prop === undefined ? undefined : prepareDisplayProp(prop),
  );
  const events = prepareDisplayEvents(contactIds);
  const contactSlots: number[] = [];
  contacts.forEach(({ window }, index) => {
    contactSlots[window.id] = index;
  });
  const boundEvents = events.flatMap((event) => {
    const slot: number | undefined = contactSlots[event.id];
    return slot === undefined ? [] : [{ ...event, slot }];
  });
  const eventAt = AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
    boundEvents.length,
    (index) => boundEvents[index]!.time,
  );

  function read(
    requestedTime: number,
  ): IAutoMovieMotionHumanPerformance.IDisplayBatch {
    const time: number = Math.min(end, Math.max(0, requestedTime));
    const live = contacts.map(({ window }) => ({
      active: window.start <= requestedTime && requestedTime < window.end,
      boundary: requestedTime === window.start || requestedTime === window.end,
    }));
    const contactPeople: boolean[] = [];
    const contactProps: boolean[] = [];
    const contactSites: boolean[][] = [];
    contacts.forEach(
      ({ person, supportPerson, supportProp, supportSite }, index) => {
        const { active, boundary } = live[index]!;
        if (!active && !boundary) return;
        contactPeople[person] = true;
        if (supportPerson >= 0) contactPeople[supportPerson] = true;
        if (supportProp >= 0) contactProps[supportProp] = true;
        if (supportProp >= 0 && supportSite !== undefined)
          (contactSites[supportProp] ?? (contactSites[supportProp] = []))[
            supportSite
          ] = true;
      },
    );
    const sampledPeople = readPeople.map((read, index) =>
      read?.sample(time, contactPeople[index] === true),
    );
    const carrierBones: CarrierBones | undefined =
      carriers.size === 0
        ? undefined
        : (second, subject, bone) => {
            if (second !== time) return undefined;
            const index: number | undefined = carriers.get(subject);
            if (index === undefined) return undefined;
            return readPeople[index]?.carrier(time, bone, sampledPeople[index]!);
          };
    const sample: IDisplaySample = {
      people: sampledPeople,
      props: readProps.map((read, index) =>
        read?.sample(
          time,
          contactProps[index] === true,
          contactSites[index],
          carrierBones,
        ),
      ),
    };
    const active: DisplayedContact[][] = [];
    const pairs = contacts.map(
      ({ window, person, effector, support }, index) => {
        if (!live[index]!.active && !live[index]!.boundary) return undefined;
        const { point, frame }: ISupportSample = support(sample);
        const pair: DisplayedContact = {
          window,
          effector: effector(sample.people[person]?.bones ?? []),
          support: point,
          ...(frame === undefined ? {} : { supportFrame: frame }),
        };
        if (live[index]!.active)
          (active[person] ?? (active[person] = [])).push(pair);
        return pair;
      },
    );
    const exact: ContactEvent[][] = [];
    for (
      let index = eventAt(requestedTime);
      index < boundEvents.length;
      ++index
    ) {
      const event = boundEvents[index]!;
      if (event.time !== requestedTime) break;
      const { person }: IBoundContact = contacts[event.slot]!;
      (exact[person] ?? (exact[person] = [])).push({
        time: event.time,
        order: event.order,
        event: { type: event.type, contact: pairs[event.slot]! },
      });
    }
    const displayedPeople = readPeople.map((read, index) =>
      read?.project(
        time,
        sample.people[index]!,
        active[index] ?? [],
        exact[index] ?? [],
      ),
    );
    const displayedProps = readProps.map((read, index) =>
      read?.project(sample.props[index]!),
    );
    return {
      requestedTime,
      time,
      people: personSlots.map((index) => displayedPeople[index]!),
      props: propSlots.map((index) => displayedProps[index]!),
    };
  }
  return Object.assign(read, {
    contacts: contacts.map(({ window }) => window),
  });
}

interface IDisplayPersonReader {
  sample(time: number, contacts: boolean): IPersonSample;
  carrier(
    time: number,
    bone: number,
    sample: IPersonSample,
  ): IAutoMovieResolvedBones | undefined;
  project(
    time: number,
    sample: IPersonSample,
    active: readonly DisplayedContact[],
    events: readonly ContactEvent[],
  ): DisplayedFrame;
}

function prepareDisplayPerson(
  demand: IPersonDemand,
  show: (subject: string) => Show | undefined,
): IDisplayPersonReader {
  const { body, subject }: IAutoMovieMotionHumanPerformer =
    demand.person.performer;
  const required: AutoMovieHumanoidBone[] = [...(demand.bones ?? [])];
  const hands:
    | readonly ReturnType<typeof HumanHand.prepareFrameRead>[]
    | undefined = demand.hands?.map(({ side, surface }) => {
    try {
      const hand = HumanHand.prepareFrameRead(body, side, surface, "relaxed");
      const bones: readonly AutoMovieHumanoidBone[] = hand.requiredBones();
      if (
        bones.some(
          (bone) => body.rest[AutoMovieEngineBoneIndex[bone]] === undefined,
        )
      )
        throw new TypeError("A required hand bone is unreachable");
      required.push(...bones);
      return hand;
    } catch (error) {
      if (!(error instanceof TypeError)) throw error;
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "handSurface",
        value: { side, surface },
        reason: `${subject} cannot display its ${side} ${surface}: ${error.message}`,
        fix: "choose a surface supplied by this performer's body",
      });
    }
  });
  const requested: number[] | undefined =
    demand.bones === undefined ? undefined : canonicalBoneSlots(demand.bones);
  const baseSlots: number[] = canonicalBoneSlots(required);
  const contactSlots: number[] = canonicalBoneSlots([
    ...required,
    ...demand.world,
  ]);
  const bones: IHumanPoseBones | undefined = demand.all
    ? preparePoseBones(body)
    : baseSlots.length === 0
      ? undefined
      : preparePoseBones(
          body,
          baseSlots.map((index) => AutoMovieEngineBoneNames[index]!),
        );
  const contactBones: IHumanPoseBones | undefined =
    demand.all || contactSlots.length === baseSlots.length
      ? bones
      : preparePoseBones(
          body,
          contactSlots.map((index) => AutoMovieEngineBoneNames[index]!),
        );
  const frame: Frame = prepareReadHumanFrame(demand.person);
  const carrierBones: IHumanPoseBones[] = [];
  for (const bone of demand.carrierBones ?? [])
    carrierBones[AutoMovieEngineBoneIndex[bone]] = preparePoseBones(body, [bone]);
  const apply: Show | undefined =
    demand.pose || contactBones !== undefined ? show(subject) : undefined;
  const demandOnly: boolean =
    apply === undefined && !demand.pose && !demand.posture && carrierBones.length === 0;
  const direct = !demandOnly || bones === undefined
    ? undefined
    : prepareReadHumanBones(
        demand.person,
        demand.all ? undefined : baseSlots.map((index) => AutoMovieEngineBoneNames[index]!),
        bones,
      );
  const directContacts = contactBones === bones
    ? direct
    : !demandOnly || contactBones === undefined
      ? undefined
      : prepareReadHumanBones(
          demand.person,
          contactSlots.map((index) => AutoMovieEngineBoneNames[index]!),
          contactBones,
        );
  return {
    sample(time: number, contacts: boolean): IPersonSample {
      const resolve: IHumanPoseBones | undefined = contacts
        ? contactBones
        : bones;
      if (!demand.pose && !demand.posture && resolve === undefined) return {};
      const read = contacts ? directContacts : direct;
      if (read !== undefined) return { bones: read(time) };
      const sampled: IHumanFrame = frame(time);
      if (!demand.pose && resolve === undefined) return { frame: sampled };
      const pose: IAutoMoviePose = apply?.(time, sampled.pose) ?? sampled.pose;
      return {
        frame: sampled,
        pose,
        ...(resolve === undefined ? {} : { bones: resolve(pose) }),
      };
    },
    carrier(time, bone, sample): IAutoMovieResolvedBones | undefined {
      const resolve: IHumanPoseBones | undefined = carrierBones[bone];
      if (resolve === undefined) return undefined;
      // Props follow the authored pose even while the person displays a bake.
      const authored: IAutoMoviePose = (sample.frame ??= frame(time)).pose;
      if (authored === sample.pose && sample.bones?.[bone] !== undefined)
        return sample.bones;
      const resolved: IAutoMovieResolvedBones[] = (sample.carrierBones ??= []);
      return (resolved[bone] ??= resolve(authored));
    },
    project(time, sampled, active, events): DisplayedFrame {
      let selected: IAutoMovieResolvedBones | undefined;
      if (demand.all) selected = sampled.bones;
      else if (requested !== undefined) {
        const sparse: (IAutoMovieResolvedBone | undefined)[] = [];
        for (const slot of requested) sparse[slot] = sampled.bones?.[slot];
        selected = sparse;
      }
      return {
        subject,
        time,
        ...(demand.pose ? { pose: sampled.pose! } : {}),
        ...(demand.posture ? { posture: sampled.frame!.posture } : {}),
        ...(selected === undefined ? {} : { bones: selected }),
        ...(hands === undefined
          ? {}
          : {
              handSurfaces: hands.map((hand) => hand.read(sampled.bones!)),
            }),
        ...(demand.contacts ? { contacts: { active, events } } : {}),
      };
    },
  };
}

/** Canonical slot order is shared by the demand closure and output projection. */
function canonicalBoneSlots(bones: readonly AutoMovieHumanoidBone[]): number[] {
  const occupied: boolean[] = [];
  for (const bone of bones) occupied[AutoMovieEngineBoneIndex[bone]] = true;
  return occupied.flatMap((_, index): number[] => [index]);
}

interface IDisplayPropReader {
  sample(
    time: number,
    contactFrame: boolean,
    contactSites: readonly boolean[] | undefined,
    carrierBones: CarrierBones | undefined,
  ): IPropSample;
  project(sample: IPropSample): DisplayedProp;
}

function prepareIndependentPropFrame({ prop, tethered, grips, driven }: Prop): (
  time: number,
) => boolean {
  if (tethered.length !== 0) return (): boolean => false;
  if (prop.motion !== undefined || (grips?.length ?? 0) === 0)
    return (): boolean => true;
  // During a root path the producer reads the drive before consulting custody.
  return (time): boolean => time < (driven?.at(time)?.end ?? -Infinity);
}

function admitDisplayPropFrame(state: Prop): void {
  state.display?.refuse?.();
  if (
    state.tethered.length !== 0 ||
    (state.prop.motion === undefined &&
      state.grips?.some((grip): boolean => grip.mount !== undefined) === true)
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop.frame",
      value: state.prop.subject,
      reason: "the prop's custody has no bound display producer",
      fix: "choose a prop with its own displayed frame or request its travel",
    });
}

function bindDisplaySite(demand: IPropDemand, id: string): number {
  const known: number = demand.siteIds.indexOf(id);
  if (known >= 0) return known;
  const { prop }: Prop = demand.state;
  const point = prop.points[id];
  const declared: IAutoMovieVector3 | undefined = point?.point;
  const index: number =
    prop.affordances?.findIndex((site) => site.id === id) ?? -1;
  const rest: IAutoMovieAffordance | undefined = prop.affordances?.[index];
  if (rest === undefined && declared === undefined) return -1;
  if (rest === undefined && prop.poseAt !== undefined) return -1;
  const placed = prop.point?.(id);
  const narrow =
    prop.poseAt === undefined && prop.articulate !== undefined
      ? (prop.articulateSite ?? prop.articulate.site)
      : undefined;
  const dynamic: boolean =
    index >= 0 && (prop.poseAt !== undefined || prop.articulate !== undefined);
  function project(
    frame: IAutoMovieRigidTransform,
    site: IAutoMovieAffordance | undefined,
  ): ISiteSample {
    const position: IAutoMovieVector3 = worldPoint(
      frame,
      site === undefined ? declared! : site.frame.translation,
    );
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      site === undefined
        ? frame.rotation
        : AutoMovieEngineQuaternion.multiply(
            frame.rotation,
            site.frame.rotation,
          ),
    );
    return {
      frame: { position, rotation },
      geometry:
        site === undefined
          ? {
              type: "normal",
              point: position,
              normal: AutoMovieEngineQuaternion.rotateVector(
                frame.rotation,
                point!.normal,
              ),
            }
          : {
              type: "frame",
              point: position,
              rotation,
              normal: upward(rotation),
            },
    };
  }
  const read: ISiteReader = {
    needsTravel: placed !== undefined || narrow !== undefined || dynamic,
    early(
      time: number,
      frame: IAutoMovieRigidTransform,
      travel: Readonly<Record<string, number>> | undefined,
    ): ISiteSample | undefined {
      const moved = placed?.(time, travel ?? {});
      if (moved !== undefined)
        return {
          frame: {
            position: moved.point,
            rotation: AutoMovieEngineQuaternion.normalize(
              moved.rotation ?? frame.rotation,
            ),
          },
          geometry: {
            type: "normal",
            point: moved.point,
            normal: moved.normal,
          },
        };
      const site: IAutoMovieAffordance | undefined =
        travel === undefined ? undefined : narrow?.call(prop, id, travel);
      if (site !== undefined) return project(frame, site);
      return dynamic && (prop.poseAt !== undefined || travel !== undefined)
        ? undefined
        : project(frame, rest);
    },
    material(frame, sites): ISiteSample {
      return project(frame, sites?.[index] ?? rest);
    },
  };
  const slot: number = demand.sites.length;
  demand.siteIds.push(id);
  demand.sites.push(read);
  return slot;
}

function prepareDisplayProp(demand: IPropDemand): IDisplayPropReader {
  const { prop }: Prop = demand.state;
  const readFrame: Prop["frame"] =
    demand.state.display?.frame ?? demand.state.frame;
  const independent: (time: number) => boolean = prepareIndependentPropFrame(
    demand.state,
  );
  const named: readonly number[] = demand.requestedSites ?? [];
  const requestedByDisplay: boolean[] = [];
  for (const index of named) requestedByDisplay[index] = true;
  const travelAt: Prop["travel"] = demand.state.travel;
  const degrees = demand.travel
    ? prepareDisplayTravel(demand.state)
    : undefined;
  const base: boolean = demand.frame || named.length > 0;
  return {
    sample(time, contactFrame, contactSites, carrierBones): IPropSample {
      const hasContactFrame: boolean = contactFrame && independent(time);
      const requested: readonly number[] =
        !hasContactFrame || contactSites === undefined
          ? named
          : demand.sites.flatMap((_, index): number[] =>
              requestedByDisplay[index] || contactSites[index] ? [index] : [],
            );
      const frame: IAutoMovieRigidTransform | undefined =
        base || hasContactFrame
          ? readFrame(time, undefined, undefined, carrierBones)
          : undefined;
      const needsTravel: boolean = requested.some(
        (index) => demand.sites[index]!.needsTravel,
      );
      const travel: Record<string, number> | undefined =
        demand.travel || needsTravel ? travelAt(time) : undefined;
      const sites: ISiteSample[] = [];
      const pending: number[] = [];
      for (const index of requested) {
        const site: ISiteSample | undefined = demand.sites[index]!.early(
          time,
          frame!,
          travel,
        );
        if (site === undefined) pending.push(index);
        else sites[index] = site;
      }
      if (pending.length > 0) {
        const material = (
          prop.poseAt?.(time, travel ?? {}) ??
          (travel === undefined ? undefined : prop.articulate?.(travel))
        )?.affordances;
        for (const index of pending)
          sites[index] = demand.sites[index]!.material(frame!, material);
      }
      const state: readonly number[] | undefined = degrees?.(travel);
      return {
        sites,
        hasContactFrame,
        ...(frame === undefined ? {} : { frame }),
        ...(state === undefined ? {} : { state }),
      };
    },
    project(sample): DisplayedProp {
      return {
        subject: prop.subject,
        ...(demand.frame ? { frame: sample.frame! } : {}),
        ...(demand.requestedSites === undefined
          ? {}
          : {
              sites: named.map((index) => sample.sites[index]!.frame),
            }),
        ...(demand.travel ? { state: sample.state! } : {}),
      };
    },
  };
}

function prepareDisplayTravel(
  state: Prop,
): (travel: Readonly<Record<string, number>> | undefined) => readonly number[] {
  const affordances: readonly IAutoMovieAffordance[] =
    state.prop.affordances ?? [];
  const writers = state.writers();
  const degrees = affordances.filter(
    (site) =>
      site.follows === undefined &&
      AutoMovieEngineAffordanceArticulation.KINDS.includes(site.kind),
  );
  const reads = degrees.map(({ id }) => {
    const followers = groupDisplayRows(
      writers.filter(
        (writer) => writer.leader === id && writer.articulation !== id,
      ),
      (writer) => writer.articulation,
    ).map(({ rows }) => {
      const key: string = rows[0]!.articulation;
      return {
        key,
        project: AutoMovieEngineAffordanceArticulation.prepareInput(
          affordances,
          key,
        ),
      };
    });
    return (travel: Readonly<Record<string, number>>): number => {
      const direct: number | undefined = travel[id];
      if (direct !== undefined) return direct;
      for (const { key, project } of followers) {
        const written: number | undefined = travel[key];
        if (written === undefined) continue;
        const result = project(written);
        if (!result.success)
          throw new Error(
            `The settled articulation ${key} cannot supply ${id}`,
          );
        return result.travel;
      }
      return 0;
    };
  });
  return (travel) => reads.map((read) => read(travel ?? {}));
}

interface IContactBoundary {
  readonly type: "start" | "end";
  readonly time: number;
  readonly id: number;
  readonly order: number;
}

function prepareDisplayContacts(
  people: readonly Person[],
  groups: IAutoMovieMotionHumanPerformanceState["groupContacts"],
): PlacedContact[] {
  const actions = people.flatMap(({ performer, segments, overlays }) =>
    [...segments, ...overlays].map((segment) => ({
      subject: performer.subject,
      segment,
    })),
  );
  actions.sort((a, b): number => a.segment.entry - b.segment.entry);
  const placed: PlacedContact[] = [];
  for (const [occurrence, { subject, segment }] of actions.entries()) {
    segment.motion.contacts.forEach((contact, index): void => {
      const start: number = Math.max(
        segment.entryTime,
        segment.offset + contact.start * segment.motion.end,
      );
      const end: number = Math.min(
        segment.end,
        segment.offset + contact.end * segment.motion.end,
      );
      if (start <= end)
        placed.push({
          subject,
          occurrence,
          index,
          contact,
          start,
          end,
          id: placed.length,
        });
    });
    const prepared = groups?.get(segment)?.contacts;
    if (prepared === undefined) continue;
    let index = segment.motion.contacts.length;
    for (const group of prepared)
      placed.push({
        ...group,
        subject,
        occurrence,
        index: index++,
        id: placed.length,
      });
  }
  return placed;
}

function prepareDisplayEvents(
  windows: readonly PlacedContact[],
): IContactBoundary[] {
  const sorted = windows.flatMap(({ start, end, id }) => [
    { type: "start" as const, time: start, group: 1, id },
    { type: "end" as const, time: end, group: start === end ? 1 : 0, id },
  ]);
  sorted.sort((a, b): number =>
    a.time < b.time
      ? -1
      : a.time > b.time
        ? 1
        : a.group - b.group || a.id - b.id,
  );
  return sorted.map(
    ({ type, time, id }, order): IContactBoundary => ({
      type,
      time,
      id,
      order,
    }),
  );
}

function prepareDisplayEffector(
  owner: IPersonDemand,
  contact: IAutoMovieMotionHumanPreparedContact,
): (bones: IAutoMovieResolvedBones) => ContactPoint {
  const { body }: IAutoMovieMotionHumanPerformer = owner.person.performer;
  if (contact.region !== undefined)
    return prepareDisplaySurface(owner, body.surfaces.regions[contact.region]);
  switch (contact.part) {
    case "leftFoot":
    case "rightFoot": {
      const side: AutoMovieHumanSide =
        contact.part === "leftFoot" ? "left" : "right";
      const suffix = side === "left" ? "Left" : "Right";
      const socket = contactWindowSocket(contact.socket);
      const required: readonly AutoMovieHumanoidBone[] =
        socket?.type === "point"
          ? [contact.part]
          : (["heel", "ball", "toe"] as const).map(
              (name) => body.surfaces.sockets[`${name}${suffix}`].bone,
            );
      const slots: number[] = required.map(
        (bone) => AutoMovieEngineBoneIndex[bone],
      );
      if (slots.some((slot) => body.rest[slot] === undefined))
        return (): ContactPoint => unavailable("unsupportedGeometry");
      owner.world.push(...required);
      const support = contact.support;
      const clearance: ReturnType<typeof prepareHumanGroundClearance> | undefined =
        support.kind !== "ground" || support.frame === undefined
          ? undefined
          : prepareHumanGroundClearance(prepareHumanGroundFrame(support));
      const held = AutoMovieMotionHumanAuditGround.prepareHeld(
        body,
        side,
        contact.socket,
        clearance,
      );
      return (bones): ContactPoint =>
        slots.some((slot) => bones[slot] === undefined)
          ? unavailable("unsupportedGeometry")
          : { geometry: { type: "point", point: held(bones).point } };
    }
    case "leftHand":
    case "rightHand": {
      const side: AutoMovieHumanSide =
        contact.part === "leftHand" ? "left" : "right";
      const suffix = side === "left" ? "Left" : "Right";
      const site =
        contact.kind === "grip"
          ? "grip"
          : contact.kind === "strike"
            ? "fist"
            : "palm";
      return prepareDisplaySurface(
        owner,
        body.surfaces.sockets[`${site}${suffix}`],
      );
    }
    case "seat":
      return prepareDisplaySurface(owner, body.surfaces.regions.seat);
    case "back":
    case "chest":
    case "head":
    case "leftUpperArm":
    case "rightUpperArm":
    case "leftLowerArm":
    case "rightLowerArm":
    case "leftUpperLeg":
    case "rightUpperLeg":
    case "leftLowerLeg":
    case "rightLowerLeg":
      return (): ContactPoint => unavailable("unsupportedGeometry");
  }
}

function prepareDisplaySurface(
  owner: IPersonDemand,
  surface: IAutoMovieHumanoidSurfaces.IFrame | undefined,
): (bones: IAutoMovieResolvedBones) => ContactPoint {
  if (surface === undefined)
    return (): ContactPoint => unavailable("unsupportedGeometry");
  const slot: number = AutoMovieEngineBoneIndex[surface.bone];
  if (owner.person.performer.body.rest[slot] === undefined)
    return (): ContactPoint => unavailable("unsupportedGeometry");
  owner.world.push(surface.bone);
  const project =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal(
      surface,
    );
  return (bones): ContactPoint => {
    const bone: IAutoMovieResolvedBone | undefined = bones[slot];
    return bone === undefined
      ? unavailable("unsupportedGeometry")
      : { geometry: { type: "normal", ...project(bone) } };
  };
}

function preparePersonSupport(
  owner: IPersonDemand,
  support: IAutoMovieMotionHumanContactWindow.ISupport & { kind: "person" },
): (bones: IAutoMovieResolvedBones) => ISupportSample {
  if (support.region !== undefined) {
    const surface = prepareDisplaySurface(
      owner,
      owner.person.performer.body.surfaces.regions[support.region],
    );
    return (bones) => ({ point: surface(bones) });
  }
  const index: number = AutoMovieEngineBoneIndex[support.bone];
  if (owner.person.performer.body.rest[index] === undefined)
    return (): ISupportSample => ({
      point: unavailable("unsupportedGeometry"),
    });
  owner.world.push(support.bone);
  return (bones): ISupportSample => {
    const bone: IAutoMovieResolvedBone | undefined = bones[index];
    return bone === undefined
      ? { point: unavailable("unsupportedGeometry") }
      : {
          frame: { position: bone.worldPosition, rotation: bone.worldRotation },
          point: unavailable("unresolvedAnchor"),
        };
  };
}

function unavailable(
  reason: IAutoMovieMotionHumanPerformance.IUnavailable["reason"],
): ContactPoint {
  return { geometry: { type: "unavailable", reason } };
}

function materialPoint(
  material: IAutoMovieMotionHumanContactWindow.IMaterial,
  frame: IAutoMovieRigidTransform,
): ContactPoint {
  return {
    geometry: {
      type: "normal",
      point: worldPoint(frame, material.point),
      normal: AutoMovieEngineQuaternion.rotateVector(
        frame.rotation,
        material.normal,
      ),
    },
  };
}

function worldPoint(
  frame: IAutoMovieRigidTransform,
  local: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    frame.position,
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, local),
  );
}

function upward(rotation: IAutoMovieQuaternion): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 });
}
