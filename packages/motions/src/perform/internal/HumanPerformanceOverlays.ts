import type {
  AutoMovieMotionHumanActionKey,
  AutoMovieMotionHumanChannelClaim,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSegment,
  IAutoMovieScheduleEntry,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanMotionChannels } from "./humanMotionChannels";
import { HumanPerformanceContacts } from "./HumanPerformanceContacts";
import { humanChannelClaims } from "../../compose/internal/humanChannelClaims";

/*
 * A planned action placed over its carrier: the channels it claims checked
 * against what the carrier yields and what the other overlays of the same span
 * hold, and the overlay added to its performer. Once the schedule is placed,
 * carriers with instance-specific yields protect their channels for their
 * entire active span.
 */
export namespace HumanPerformanceOverlays {
  /*
   * Place a prepared overlay on its carrier: the carrier must yield every
   * channel its tracks write.
   */
  export function place(
    self: IAutoMovieMotionHumanPerformanceState,
    person: IAutoMovieMotionHumanSegment.IPerson,
    carrier: IAutoMovieMotionHumanSegment,
    segment: IAutoMovieMotionHumanSegment,
  ): void {
    const overlay: IAutoMovieMotionHumanSegment.IOverlay = Object.assign(
      segment,
      { channels: humanMotionChannels(segment.motion) },
    );
    requireYielded(carrier, overlay.name, overlay.channels);
    HumanPerformanceContacts.hold(person, overlay, true);
    self.riding[overlay.entry] = true;
    person.overlays.push(overlay);
  }

  /*
   * Publish the just-placed overlay's scheduled end and check its claims
   * against earlier placements over the actual shared interval.
   * Parameter person: The performer whose last overlay was just scheduled.
   * Parameter entry: The scheduled overlay, including its resolved end in film
   * seconds.
   * When both overlays use a channel during a shared
   * span.
   */
  export function finish(
    person: IAutoMovieMotionHumanSegment.IPerson,
    entry: IAutoMovieScheduleEntry,
  ): void {
    const overlay: IAutoMovieMotionHumanSegment.IOverlay =
      person.overlays.at(-1)!;
    overlay.end = entry.end;
    for (let i: number = 0; i < overlay.index; ++i) {
      const other: IAutoMovieMotionHumanSegment.IOverlay = person.overlays[i]!;
      const start: number = Math.max(overlay.entryTime, other.entryTime);
      if (Math.min(overlay.end, other.end) <= start + 1e-9) continue;

      const shared: AutoMovieMotionHumanChannelClaim[] =
        overlay.channels.filter(
          (c: AutoMovieMotionHumanChannelClaim): boolean =>
            humanChannelClaims(other.channels, c) ||
            other.channels.some(
              (o: AutoMovieMotionHumanChannelClaim): boolean =>
                humanChannelClaims([c], o),
            ),
        );
      if (shared.length !== 0)
        throw locate(
          person,
          overlay,
          new AutoMovieMotionHumanRefusal({
            kind: "channel",
            axis: "over",
            value: shared,
            reason: `${overlay.name} claims ${overlay.channels.join(", ")} while ${other.name} (${other.id}) claims ${other.channels.join(", ")}: both take ${shared.join(", ")} from ${start.toFixed(2)} s`,
            fix: `give one of them the other hand, or let ${other.name} end first (put ${overlay.name} after it in the same overlay)`,
          }),
          entry.intent.capability,
        );
    }
  }

  /*
   * Check the active spans of carriers that specify their own channel
   * ownership. Placement can add or cut another action after admitting an
   * overlay.
   * Parameter person: The performer with every action and overlay placed.
   * When an overlay still running claims a channel the
   * new carrier needs.
   */
  export function validate(person: IAutoMovieMotionHumanSegment.IPerson): void {
    const overlays: IAutoMovieMotionHumanSegment.IOverlay[] = [
      ...person.overlays,
    ].sort((a, b): number => a.entryTime - b.entryTime || a.entry - b.entry);
    let active: readonly IAutoMovieMotionHumanSegment.IOverlay[] = [];
    let cursor: number = 0;
    for (const [index, carrier] of person.segments.entries()) {
      const next: number = person.segments[index + 1]?.entryTime ?? Infinity;
      if (next <= carrier.entryTime || carrier.motion.yields === undefined)
        continue;

      while (cursor < overlays.length && overlays[cursor]!.entryTime < next) {
        const overlay: IAutoMovieMotionHumanSegment.IOverlay =
          overlays[cursor++]!;
        if (overlay.end > carrier.entryTime + 1e-9) active = [...active, overlay];
      }
      for (const overlay of active) {
        if (overlay.end <= carrier.entryTime + 1e-9) {
          active = active.filter(
            (other: IAutoMovieMotionHumanSegment.IOverlay): boolean =>
              other !== overlay,
          );
          continue;
        }
        const start: number = Math.max(carrier.entryTime, overlay.entryTime);
        const end: number = Math.min(next, overlay.end);
        if (end <= start + 1e-9) continue;

        try {
          requireYielded(carrier, overlay.name, overlay.channels);
        } catch (error) {
          if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
          throw locate(person, overlay, error);
        }
      }
    }
  }

  /*
   * Locate a refusal by the overlay's placement order among actions of its id.
   */
  function locate(
    person: IAutoMovieMotionHumanSegment.IPerson,
    overlay: IAutoMovieMotionHumanSegment.IOverlay,
    error: AutoMovieMotionHumanRefusal,
    act: AutoMovieMotionHumanActionKey = overlay.name,
  ): ReturnType<AutoMovieMotionHumanRefusal["locate"]> {
    return error.locate({
      performer: person.performer.subject,
      act,
      instance:
        1 +
        [...person.segments, ...person.overlays].filter(
          (entry: IAutoMovieMotionHumanSegment): boolean =>
            entry.id === overlay.id && entry.entry < overlay.entry,
        ).length,
    });
  }

  /*
   * Refuses a claimed channel that the carrier keeps for itself.
   */
  function requireYielded(
    carrier: IAutoMovieMotionHumanSegment,
    name: AutoMovieMotionHumanActionKey,
    channels: readonly AutoMovieMotionHumanChannelClaim[],
  ): void {
    const yielded: readonly AutoMovieMotionHumanChannelClaim[] =
      carrier.motion.yields ?? [];

    // A yielded hand covers its digits. Yielding one digit does not give
    // up the rest of the hand.
    const kept: AutoMovieMotionHumanChannelClaim[] = channels.filter(
      (c: AutoMovieMotionHumanChannelClaim): boolean =>
        !humanChannelClaims(yielded, c),
    );
    if (kept.length !== 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "channel",
        axis: "over",
        value: kept,
        feasible: { kind: "alternatives", values: [...yielded] },
        reason: `${name} claims ${channels.join(", ")}, and ${carrier.name} (${carrier.id}) keeps ${kept.join(", ")} for itself (it yields ${yielded.join(", ") || "nothing"})`,
        fix: `end ${name} before ${carrier.name} begins, use a yielded channel, or perform ${name} as an action of its own`,
      });
  }
}

/*
 * The record of `IPlaceResult`'s site.
 */

/*
 * The record of `IPlaceEventsItemResult`'s site.
 */
