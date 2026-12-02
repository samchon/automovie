import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformanceHold,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { HumanPerformanceHold } from "./HumanPerformanceHold";
import { refuseHumanMissing } from "./refuseHumanMissing";
import { HumanPerformanceTether } from "./HumanPerformanceTether";
import { HumanPropHold } from "./HumanPropHold";
import type { IHumanFrame } from "./IHumanFrame";
import { prepareReadHumanFrame } from "./readHumanFrame";
import { preparePlaceDemandedHumanPerformer } from "./placeDemandedHumanPerformer";
import { findHumanPerson } from "./findHumanPerson";
import { findHumanProp } from "./findHumanProp";

/*
 * What a performance is read by: a person's pose, posture and bones, a prop's
 * frame and the hands that hold it, the placed actions, a person's root on the
 * floor plan, and the refusals for what is missing.
 */
export namespace HumanPerformanceRead {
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
  ): (t: number) => IAutoMoviePose {
    const frame: (t: number) => IHumanFrame = prepareFrame(self, subject);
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
      frame: (t, own, path = []): IAutoMovieRigidTransform =>
        tied.apply(t, state.frame(t, own, path), own, path),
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
  ): (t: number) => IAutoMovieRigidTransform {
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
    const frame: (bones: IAutoMovieResolvedBones) => IAutoMovieRigidTransform =
      HumanPropHold.prepareFrame(body, { side });
    return (t: number): IAutoMovieRigidTransform => frame(bones(t));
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
    const frame: (t: number) => IHumanFrame = prepareFrame(self, subject);
    return (t: number): IAutoMovieMotionHumanPosture["root"] =>
      frame(t).posture.root;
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
   * A reader of a person the performance declares none under, refused where it
   * is read.
   */
  function prepareMissing(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
  ): () => never {
    return (): never => {
      throw missing(self, subject);
    };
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
