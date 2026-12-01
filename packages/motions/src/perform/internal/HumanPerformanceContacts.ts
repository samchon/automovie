import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanMotionChannels } from "./humanMotionChannels";

/*
 * The holds a person's placed actions take, hand over and leave.
 */
export namespace HumanPerformanceContacts {
  /*
   * Settle what a newly planned action does to the props its performer holds,
   * whether it carries the body or rides a carrier: a grip window on a held
   * prop takes that hand over from the hold, any other use of a holding hand is
   * refused, and the props the action leaves held become holds of its own.
   */
  export function hold(
    person: IAutoMovieMotionHumanSegment.IPerson,
    segment: IAutoMovieMotionHumanSegment,
    riding: boolean,
  ): void {
    const motion: IAutoMovieMotionHumanPrepared = segment.motion;
    const written: readonly AutoMovieMotionHumanChannel[] =
      humanMotionChannels(motion);
    for (const held of person.holds) {
      if (held.until !== Infinity) continue;
      const take:
        | IAutoMovieMotionHumanPreparedContact
        | undefined = motion.contacts.find(
        (c: IAutoMovieMotionHumanPreparedContact): boolean =>
          c.part === `${held.side}Hand` &&
          c.kind === "grip" &&
          c.support.kind === "prop" &&
          c.support.carries !== false &&
          c.support.subject === held.prop &&
          segment.start + c.from * motion.duration <= segment.end + 1e-9 &&
          segment.start + c.to * motion.duration >= segment.entryTime - 1e-9,
      );
      if (take !== undefined) {
        held.until = Math.max(
          held.from,
          segment.entryTime,
          segment.start + take.from * motion.duration,
        );
        // A closed hold names the action that took it over, for cut rollback.
        held.takenBy = segment.entry;
        if (riding) held.riding = true;
      } else if (written.includes(`${held.side}Arm`) &&
        motion.contacts.some(
          (c: IAutoMovieMotionHumanPreparedContact): boolean =>
            c.part === `${held.side}Hand`,
        ))
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: "hand",
          value: held.side,
          feasible: {
            kind: "alternatives",
            values: person.holds.some(
              (h: IAutoMovieMotionHumanSegment.IHeld): boolean =>
                h.until === Infinity && h.side !== held.side,
            )
              ? []
              : [held.side === "left" ? "right" : "left"],
          },
          reason: `${segment.name} needs the ${held.side} hand, which holds ${held.prop} since ${held.source === undefined ? "the film's start" : `${held.source.name} (${held.source.id})`}`,
          fix: `put ${held.prop} down or hand it over first, or perform ${segment.name} with the free hand`,
        });
    }
    for (const hold of motion.holds) {
      const from: number = segment.start + hold.from * motion.duration;
      if (
        from > segment.end + 1e-9 ||
        (hold.caught !== undefined && from < segment.entryTime - 1e-9)
      )
        continue;
      person.holds.push({
        side: hold.side,
        prop: hold.prop,
        fingers: hold.fingers ?? {},
        source: segment,
        ...(hold.use === undefined ? {} : { use: hold.use }),
        from,
        ...(hold.caught === undefined ? {} : { caught: hold.caught }),
        until: Infinity,
      });
    }
  }

  /*
   * Roll back holds and takeovers in the part of an action removed by a cut.
   * Parameter person: The performer whose action was cut.
   * Parameter entry: The cut action's schedule index.
   * Parameter end: The inclusive film second where that action now ends.
   */
  export function cutHolds(
    person: IAutoMovieMotionHumanSegment.IPerson,
    entry: number,
    end: number,
  ): void {
    let next: number = 0;
    for (const held of person.holds) {
      if (held.source?.entry === entry && held.from > end + 1e-9) continue;
      if (held.until > end + 1e-9 && held.takenBy === entry) {
        held.until = Infinity;
        held.riding = undefined;
        held.takenBy = undefined;
      }
      person.holds[next++] = held;
    }
    person.holds.length = next;
  }
}
