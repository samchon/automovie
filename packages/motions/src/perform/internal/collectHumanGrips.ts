import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

/*
 * A prop's spans in the order they begin: the ones its definition states, where
 * the performance declares it, and the ones the actions placed so far give.
 */
export function collectHumanGrips(
  self: Pick<IAutoMovieMotionHumanPerformanceState, "people">,
  subject: string,
  definition: IAutoMovieMotionHumanProp | undefined,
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
      from: -Infinity,
      to: Infinity,
      offset: declared.offset,
    });
  const mounted: IAutoMovieMotionHumanProp.IMounted | undefined =
    definition?.mounted;
  if (mounted !== undefined)
    worn.push({
      subject: mounted.prop,
      side: "right",
      mount: { prop: mounted.prop, point: mounted.point },
      from: -Infinity,
      to: Infinity,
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
          const from: number = segment.start + w.from * segment.motion.duration;
          if (from >= segment.entryTime - 1e-9 && from <= segment.end + 1e-9)
            worn.push({
              subject: w.wearer ?? person.performer.subject,
              side: "right",
              bone: w.bone,
              from,
              to: Infinity,
            });
        }

    // A prop set on another prop's socket rides it like a worn one.
    for (const segment of segments)
      for (const m of segment.motion.mounts)
        if (m.prop === subject) {
          const from: number = segment.start + m.from * segment.motion.duration;
          if (from >= segment.entryTime - 1e-9 && from <= segment.end + 1e-9)
            worn.push({
              subject: person.performer.subject,
              side: "right",
              mount: {
                prop: m.onto,
                point: m.point,
                ...(m.offset === undefined ? {} : { seated: true }),
              },
              from,
              to: Infinity,
              ...(m.offset === undefined ? {} : { offset: m.offset }),
            });
        }
    for (const held of person.holds)
      if (held.prop === subject)
        out.push({
          subject: person.performer.subject,
          side: held.side,
          from: held.from,
          to: held.until,
          ...(held.caught === undefined ? {} : { caught: held.caught }),
          // A prop held from the film's start keeps the offset its grasp
          // resolved; any other is seated where the hand closed on it.
          ...(held.offset === undefined ? {} : { offset: held.offset }),
        });
    for (const segment of segments)
      for (const c of segment.motion.contacts)
        if (
          c.kind === "grip" &&
          c.support.kind === "prop" &&
          c.support.carries !== false &&
          c.support.subject === subject &&
          (c.part === "leftHand" || c.part === "rightHand")
        ) {
          const from: number = Math.max(
            segment.entryTime,
            segment.start + c.from * segment.motion.duration,
          );
          const to: number = Math.min(
            segment.end,
            segment.start + c.to * segment.motion.duration,
          );
          if (to >= from)
            out.push({
              subject: person.performer.subject,
              side: c.part === "leftHand" ? "left" : "right",
              from,
              to,
            });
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
      if (g.from > w.from + 1e-9 && g.from < w.to) w.to = g.from;
  // Likewise a hand's hold ends where a wear or a mount that starts
  // within it takes the prop: a prop set on a socket or a bone is carried
  // by it alone from then on, not by the hand that let it go.
  for (const g of out)
    for (const w of worn)
      if (w.from > g.from + 1e-9 && w.from < g.to) g.to = w.from;
  out.push(...worn);
  out.sort(
    (
      a: IAutoMovieMotionHumanPerformanceState.IGrip,
      b: IAutoMovieMotionHumanPerformanceState.IGrip,
    ): number => a.from - b.from,
  );
  return out;
}
