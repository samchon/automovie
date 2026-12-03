import type {
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanMotionDrives } from "./humanMotionChannels";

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
    for (const held of person.holds) {
      if (held.end !== Infinity) continue;
      const hand: "leftHand" | "rightHand" =
        held.side === "left" ? "leftHand" : "rightHand";
      const take:
        | IAutoMovieMotionHumanPreparedContact
        | undefined = motion.contacts.find(
        (c: IAutoMovieMotionHumanPreparedContact): boolean =>
          c.part === hand &&
          c.kind === "grip" &&
          c.support.kind === "prop" &&
          c.support.carries !== false &&
          c.support.subject === held.prop &&
          segment.offset + c.start * motion.end <= segment.end + 1e-9 &&
          segment.offset + c.end * motion.end >= segment.entryTime - 1e-9,
      );
      if (take !== undefined) {
        held.end = Math.max(
          held.start,
          segment.entryTime,
          segment.offset + take.start * motion.end,
        );
        // A closed hold names the action that took it over, for cut rollback.
        held.takenBy = segment.entry;
        if (riding) held.riding = true;
      } else if (humanMotionDrives(motion, held.side))
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: "hand",
          value: held.side,
          feasible: {
            kind: "alternatives",
            values: person.holds.some(
              (h: IAutoMovieMotionHumanSegment.IHeld): boolean =>
                h.end === Infinity && h.side !== held.side,
            )
              ? []
              : [held.side === "left" ? "right" : "left"],
          },
          reason: `${segment.name} needs the ${held.side} hand, which holds ${held.prop} since ${held.source === undefined ? "the film's start" : `${held.source.name} (${held.source.id})`}`,
          fix: `put ${held.prop} down or hand it over first, or perform ${segment.name} with the free hand`,
        });
    }
    for (const hold of motion.holds) {
      // Use the admitted film second of a pinned catch: reconstructing it
      // from the fraction can place a receipt past a coincident cut.
      const from: number = hold.caught?.at ?? segment.offset + hold.start * motion.end;
      if (
        from > segment.end + 1e-9 ||
        ((hold.caught !== undefined || hold.rebound !== undefined) &&
          from < segment.entryTime - 1e-9)
      )
        continue;
      person.holds.push({
        side: hold.side,
        prop: hold.prop,
        fingers: hold.fingers ?? {},
        source: segment,
        ...(hold.use === undefined ? {} : { use: hold.use }),
        start: from,
        ...(hold.caught === undefined ? {} : { caught: hold.caught }),
        ...(hold.rebound === undefined ? {} : { rebound: hold.rebound }),
        end: Infinity,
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
      if (held.source?.entry === entry && held.start > end + 1e-9) continue;
      if (held.end > end + 1e-9 && held.takenBy === entry) {
        held.end = Infinity;
        held.riding = undefined;
        held.takenBy = undefined;
      }
      person.holds[next++] = held;
    }
    person.holds.length = next;
  }
}
