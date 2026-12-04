import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/*
 * A prop's spans in the order they begin: the ones its definition states, where
 * the performance declares it, and the ones the actions placed so far give.
 */
export function collectHumanGrips(
  self: Pick<IAutoMovieMotionHumanPerformanceState, "people">,
  subject: string,
  definition: IAutoMovieMotionHumanProp | undefined,
  rebind?: (() => void)[],
): IAutoMovieMotionHumanPerformanceState.IGrip[] {
  const out: IAutoMovieMotionHumanPerformanceState.IGrip[] = [];
  const worn: IAutoMovieMotionHumanPerformanceState.IGrip[] = [];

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
  for (const person of self.people) {
    const segments: readonly IAutoMovieMotionHumanSegment[] = [
      ...person.segments,
      ...person.overlays,
    ];
    for (const segment of segments)
      for (const w of segment.motion.wears)
        if (w.prop === subject) {
          const from: number = segment.offset + w.start * segment.motion.end;
          if (from >= segment.entryTime - 1e-9 && from <= segment.end + 1e-9)
            worn.push({
              subject: w.wearer ?? person.performer.subject,
              side: "right",
              bone: w.bone,
              start: from,
              end: Infinity,
            });
        }

    // A prop set on another prop's socket rides it like a worn one.
    for (const segment of segments)
      for (const m of segment.motion.mounts)
        if (m.prop === subject) {
          const from: number = segment.offset + m.start * segment.motion.end;
          if (from >= segment.entryTime - 1e-9 && from <= segment.end + 1e-9)
            worn.push({
              subject: person.performer.subject,
              side: "right",
              mount: {
                prop: m.onto,
                point: m.point,
                ...(m.offset === undefined ? {} : { seated: true }),
              },
              start: from,
              end: Infinity,
              ...(m.offset === undefined ? {} : { offset: m.offset }),
            });
        }
    const continuing: IContinuing[] = [];
    for (const held of person.holds)
      if (held.prop === subject) {
        const grip: IAutoMovieMotionHumanPerformanceState.IGrip = {
          subject: person.performer.subject,
          side: held.side,
          retained: true,
          start: held.start,
          end: held.end,
          ...(held.caught === undefined ? {} : { caught: held.caught }),
          ...(held.rebound === undefined ? {} : { rebound: held.rebound }),
          // A prop held from the film's start keeps the offset its grasp
          // resolved; any other is seated where the hand closed on it.
          ...(held.offset === undefined ? {} : { offset: held.offset }),
        };
        out.push(grip);
        if (held.source !== undefined)
          continuing.push({ source: held.source, grip });
      }
    for (const segment of segments)
      for (const [index, c] of segment.motion.contacts.entries())
        if (
          c.kind === "grip" &&
          c.support.kind === "prop" &&
          c.support.carries !== false &&
          c.support.subject === subject &&
          (c.part === "leftHand" || c.part === "rightHand")
        ) {
          const from: number = Math.max(
            segment.entryTime,
            segment.offset + c.start * segment.motion.end,
          );
          const to: number = Math.min(
            segment.end,
            segment.offset + c.end * segment.motion.end,
          );
          if (to >= from) {
            const side: "left" | "right" = c.part === "leftHand"
              ? "left"
              : "right";
            const rebound: IAutoMovieMotionHumanPerformanceState.IGrip["rebound"] =
              continuing.find(({ source, grip }): boolean =>
                source === segment && grip.side === side && grip.start === from,
              )?.grip.rebound;
            const grip: IAutoMovieMotionHumanPerformanceState.IGrip = {
              subject: person.performer.subject,
              side,
              start: from,
              end: to,
              ...(c.support.materialParticle === undefined
                ? {}
                : { materialParticle: c.support.materialParticle }),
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
                grip.inHand = prepareDisplacement(
                  segment,
                  contact,
                  contact.inHand,
                );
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
  }

  // A worn span lasts until the first grip, wear or mount that starts
  // after it: a prop rides one carrier at a time.
  const carriers: IAutoMovieMotionHumanPerformanceState.IGrip[] = [
    ...out,
    ...worn,
  ];
  for (const w of worn)
    for (const g of carriers)
      if (g.start > w.start + 1e-9 && g.start < w.end) w.end = g.start;
  // Likewise a hand's hold ends where a wear or a mount that starts
  // within it takes the prop: a prop set on a socket or a bone is carried
  // by it alone from then on, not by the hand that let it go.
  for (const g of out)
    for (const w of worn)
      if (w.start > g.start + 1e-9 && w.start < g.end) g.end = w.start;
  out.push(...worn);
  out.sort(
    (
      a: IAutoMovieMotionHumanPerformanceState.IGrip,
      b: IAutoMovieMotionHumanPerformanceState.IGrip,
    ): number => a.start - b.start,
  );
  return out;
}

/* A hold declared by the same action as its contact can outlast that contact. */
interface IContinuing {
  source: IAutoMovieMotionHumanSegment;
  grip: IAutoMovieMotionHumanPerformanceState.IGrip;
}

/* Read the contact's authored share on film seconds even when it is cut. */
function prepareDisplacement(
  segment: IAutoMovieMotionHumanSegment,
  contact: IAutoMovieMotionHumanPreparedContact,
  read: NonNullable<IAutoMovieMotionHumanPreparedContact["inHand"]>,
): NonNullable<IAutoMovieMotionHumanPerformanceState.IGrip["inHand"]> {
  const start: number = segment.offset + contact.start * segment.motion.end;
  const span: number = (contact.end - contact.start) * segment.motion.end;
  return (t, grip, readGrip): IAutoMovieRigidTransform =>
    read(
      span > 0 ? Math.min(1, Math.max(0, (t - start) / span)) : 1,
      grip,
      readGrip,
    );
}
