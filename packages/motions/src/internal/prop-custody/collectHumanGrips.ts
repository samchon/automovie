import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionPropMount,
  IAutoMovieMotionPropWear,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

type Person = IAutoMovieMotionHumanSegment.IPerson;
type Segment = IAutoMovieMotionHumanSegment;
type Grip = IAutoMovieMotionHumanPerformanceState.IGrip;

interface IGripSourceEpoch {
  readonly subjects: ReadonlySet<string>;
  sources?: ReadonlyMap<string, readonly IPersonGripSources[]>;
}

interface IPersonGripSources {
  readonly subject: string;
  readonly sources: Iterable<GripSource>;
}

interface IWearSource {
  readonly type: "wear";
  readonly subject: string;
  readonly segment: Segment;
  readonly wear: IAutoMovieMotionPropWear;
}

interface IMountSource {
  readonly type: "mount";
  readonly subject: string;
  readonly segment: Segment;
  readonly mount: IAutoMovieMotionPropMount;
}

interface IHoldSource {
  readonly type: "hold";
  readonly subject: string;
  readonly hold: IAutoMovieMotionHumanSegment.IHeld;
}

interface IContactSource {
  readonly type: "contact";
  readonly subject: string;
  readonly segment: Segment;
  readonly index: number;
  readonly contact: IAutoMovieMotionHumanPreparedContact;
  readonly materialParticle: Grip["materialParticle"];
  readonly side: Grip["side"];
}

type GripSource = IWearSource | IMountSource | IHoldSource | IContactSource;

/** Collect a prop's grip spans in chronological order. */
export function collectHumanGrips(
  self: Pick<IAutoMovieMotionHumanPerformanceState, "people">,
  subject: string,
  definition: IAutoMovieMotionHumanProp | undefined,
  rebind?: (() => void)[],
  epoch?: IGripSourceEpoch,
): Grip[] {
  const out: Grip[] = [];
  const worn: Grip[] = [];

  // A fixture bears the hands that grip it and is never carried by them.
  if (definition?.fixed === true) return out;
  const declared: IAutoMovieMotionHumanProp.IWorn | undefined =
    definition?.worn;
  if (declared !== undefined)
    worn.push({
      subject: declared.subject,
      side: "right",
      bone: declared.bone,
      start: -Infinity,
      end: Infinity,
      offset: declared.offset,
    });
  const mounted: IAutoMovieMotionHumanProp.IMounted | undefined =
    definition?.mounted;
  if (mounted !== undefined)
    worn.push({
      subject: mounted.prop,
      side: "right",
      mount: { prop: mounted.prop, point: mounted.point },
      start: -Infinity,
      end: Infinity,
      offset: mounted.offset,
    });

  // Live placement reads the sources it has now. Final settlement shares an
  // index of the placed declarations, before any action's motion is replaced.
  const people: Iterable<IPersonGripSources> =
    epoch === undefined
      ? readLiveGripSources(self.people, subject)
      : ((epoch.sources ??= indexGripSources(self.people, epoch.subjects)).get(
          subject,
        ) ?? []);
  for (const { subject: performer, sources } of people) {
    const continuing: IContinuing[] = [];
    for (const source of sources) {
      if (source.type === "wear") {
        const { segment, wear } = source;
        const from: number = segment.offset + wear.start * segment.motion.end;
        if (from >= segment.entryTime - 1e-9 && from <= segment.end + 1e-9)
          worn.push({
            subject: wear.wearer ?? performer,
            side: "right",
            bone: wear.bone,
            start: from,
            end: Infinity,
          });
        continue;
      }
      if (source.type === "mount") {
        const { segment, mount } = source;
        const from: number = segment.offset + mount.start * segment.motion.end;
        if (from >= segment.entryTime - 1e-9 && from <= segment.end + 1e-9)
          worn.push({
            subject: performer,
            side: "right",
            mount: {
              prop: mount.onto,
              point: mount.point,
              ...(mount.offset === undefined ? {} : { seated: true }),
            },
            start: from,
            end: Infinity,
            ...(mount.offset === undefined ? {} : { offset: mount.offset }),
          });
        continue;
      }
      if (source.type === "hold") {
        const held: IAutoMovieMotionHumanSegment.IHeld = source.hold;
        const grip: Grip = {
          subject: performer,
          side: held.side,
          retained: true,
          start: held.start,
          end: held.end,
          ...(held.caught === undefined ? {} : { caught: held.caught }),
          ...(held.rebound === undefined ? {} : { rebound: held.rebound }),
          // Initially held props keep the offset resolved by their grasp.
          ...(held.offset === undefined ? {} : { offset: held.offset }),
        };
        out.push(grip);
        if (held.source !== undefined)
          continuing.push({ source: held.source, grip });
        continue;
      }

      const { segment, index, contact: c, side, materialParticle } = source;
      const from: number = Math.max(
        segment.entryTime,
        segment.offset + c.start * segment.motion.end,
      );
      const to: number = Math.min(
        segment.end,
        segment.offset + c.end * segment.motion.end,
      );
      if (!(to >= from)) continue;
      const rebound: Grip["rebound"] = continuing.find(
        ({ source, grip }): boolean =>
          source === segment && grip.side === side && grip.start === from,
      )?.grip.rebound;
      const grip: Grip = {
        subject: performer,
        side,
        start: from,
        end: to,
        ...(materialParticle === undefined ? {} : { materialParticle }),
        ...(rebound === undefined ? {} : { rebound }),
      };
      out.push(grip);
      if (c.inHand === undefined) continue;
      grip.inHand = prepareDisplacement(segment, c, c.inHand);
      rebind?.push((): void => {
        const contact: IAutoMovieMotionHumanPreparedContact | undefined =
          segment.motion.contacts[index];
        if (
          contact?.inHand !== undefined &&
          contact.part === c.part &&
          contact.kind === c.kind &&
          contact.support.kind === "prop" &&
          contact.support.subject === subject
        )
          grip.inHand = prepareDisplacement(segment, contact, contact.inHand);
      });
      for (const { source, grip: next } of continuing)
        if (
          source === segment &&
          next.side === grip.side &&
          next.start === from &&
          next.end > to
        )
          next.inHand = (t, shown, readGrip): IAutoMovieRigidTransform => {
            const sample: number = Math.min(t, grip.end);
            return grip.inHand!(
              sample,
              sample === t ? shown : readGrip?.(sample),
              readGrip,
            );
          };
    }
  }

  // Wear lasts until a later grip, wear or mount takes over.
  const carriers: Grip[] = [...out, ...worn];
  for (const w of worn)
    for (const g of carriers)
      if (g.start > w.start + 1e-9 && g.start < w.end) w.end = g.start;
  // A hand's hold ends as a later wear or mount takes over.
  for (const g of out)
    for (const w of worn)
      if (w.start > g.start + 1e-9 && w.start < g.end) g.end = w.start;
  out.push(...worn);
  out.sort((a: Grip, b: Grip): number => a.start - b.start);
  return out;
}

function indexGripSources(
  people: readonly Person[],
  subjects: ReadonlySet<string>,
): ReadonlyMap<string, readonly IPersonGripSources[]> {
  const byProp: Map<string, IPersonGripSources[]> = new Map();
  const includes = (subject: string): boolean => subjects.has(subject);
  for (const person of people) {
    const grouped: Map<string, GripSource[]> = new Map();
    for (const source of readGripSources(person, includes)) {
      const group: GripSource[] | undefined = grouped.get(source.subject);
      if (group === undefined) grouped.set(source.subject, [source]);
      else group.push(source);
    }
    for (const [subject, sources] of grouped) {
      const entry: IPersonGripSources = { subject: person.performer.subject, sources };
      const entries: IPersonGripSources[] | undefined = byProp.get(subject);
      if (entries === undefined) byProp.set(subject, [entry]);
      else entries.push(entry);
    }
  }
  return byProp;
}

function* readLiveGripSources(
  people: readonly Person[],
  subject: string,
): Iterable<IPersonGripSources> {
  const includes = (prop: string): boolean => prop === subject;
  for (const person of people)
    yield {
      subject: person.performer.subject,
      sources: readGripSources(person, includes),
    };
}

function* readGripSources(
  person: Person,
  includes: (subject: string) => boolean,
): Iterable<GripSource> {
  const segments: readonly Segment[] = [...person.segments, ...person.overlays];
  for (const segment of segments)
    for (const wear of segment.motion.wears)
      if (includes(wear.prop))
        yield { type: "wear", subject: wear.prop, segment, wear };
  for (const segment of segments)
    for (const mount of segment.motion.mounts)
      if (includes(mount.prop))
        yield { type: "mount", subject: mount.prop, segment, mount };
  for (const hold of person.holds)
    if (includes(hold.prop)) yield { type: "hold", subject: hold.prop, hold };
  for (const segment of segments)
    for (const [index, contact] of segment.motion.contacts.entries()) {
      const { kind, support, part } = contact;
      if (
        kind !== "grip" ||
        support.kind !== "prop" ||
        support.carries === false ||
        !includes(support.subject) ||
        (part !== "leftHand" && part !== "rightHand")
      )
        continue;
      yield {
        type: "contact",
        subject: support.subject,
        segment,
        index,
        contact,
        materialParticle: support.materialParticle,
        side: part === "leftHand" ? "left" : "right",
      };
    }
}

/* A hold declared by the same action as its contact can outlast that contact. */
interface IContinuing {
  source: Segment;
  grip: Grip;
}

/* Read the contact's authored share on film seconds even when it is cut. */
function prepareDisplacement(
  segment: Segment,
  contact: IAutoMovieMotionHumanPreparedContact,
  read: NonNullable<IAutoMovieMotionHumanPreparedContact["inHand"]>,
): NonNullable<Grip["inHand"]> {
  const start: number = segment.offset + contact.start * segment.motion.end;
  const span: number = (contact.end - contact.start) * segment.motion.end;
  return (t, grip, readGrip): IAutoMovieRigidTransform =>
    read(
      span > 0 ? Math.min(1, Math.max(0, (t - start) / span)) : 1,
      grip,
      readGrip,
    );
}
