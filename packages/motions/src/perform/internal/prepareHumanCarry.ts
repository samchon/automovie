import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import { HumanSegmentClock } from "./HumanSegmentClock";
import { humanMotionDrives } from "./humanMotionChannels";

/*
 * The holds that ride an action at a film second: those an earlier action left
 * in a hand it does not drive. Earlier riding holds retain priority through
 * their takeover fade.
 *
 * A hold rides only once its carry can be captured: its capture instant, the
 * later of its start and its source action's end, must have passed, or be now
 * with that source ending before the carrier does. A carry is captured from
 * its source action's last pose, so a hold that a later action takes at the
 * carrier's boundary would make that capture evaluate the later action, whose
 * own carries capture the first hold again.
 */
export function prepareHumanCarry(
  holds: readonly IAutoMovieMotionHumanSegment.IHeld[],
  segment: Pick<
    IAutoMovieMotionHumanSegment,
    "entry" | "motion" | "end" | "entryTime"
  >,
): (t: number) => readonly IAutoMovieMotionHumanSegment.IHeld[] {
  const driven: Readonly<
    Record<IAutoMovieMotionHumanSegment.IHeld["side"], boolean>
  > = {
    left: humanMotionDrives(segment.motion, "left"),
    right: humanMotionDrives(segment.motion, "right"),
  };
  const riders: readonly IRider[] = holds
    .filter(
      (held: IAutoMovieMotionHumanSegment.IHeld): boolean =>
        !driven[held.side] && held.source?.entry !== segment.entry,
    )
    .map((held: IAutoMovieMotionHumanSegment.IHeld): IRider => {
      // A prop held from the film's start is captured from the initial
      // posture, before any action.
      const captured: number =
        held.source === undefined
          ? -Infinity
          : Math.max(held.from, held.source.end);
      return {
        held,
        side: held.side,
        riding: held.riding === true,
        start: held.from,
        captured,
        // Captured at the carrier's own second, from an action that ends
        // before it.
        opens: held.source === undefined || held.source.end < segment.end,
        end:
          held.riding === true
            ? held.until + HumanSegmentClock.FADE
            : segment.entryTime < held.until
              ? Infinity
              : held.until,
      };
    });
  return (t: number): readonly IAutoMovieMotionHumanSegment.IHeld[] => {
    const live: readonly IRider[] = riders.filter(
      ({ captured, opens, start, end }: IRider): boolean =>
        (captured < t || (captured === t && opens)) && start <= t && t < end,
    );
    return live
      .filter(
        ({ side }: IRider, i: number): boolean =>
          !live
            .slice(0, i)
            .some(
              (earlier: IRider): boolean =>
                earlier.riding && earlier.side === side,
            ),
      )
      .map(({ held }: IRider): IAutoMovieMotionHumanSegment.IHeld => held);
  };
}

/*
 * A hold as an action carries it.
 */
interface IRider {
  /* The hold. */
  held: IAutoMovieMotionHumanSegment.IHeld;

  /* Its hand. */
  side: IAutoMovieMotionHumanSegment.IHeld["side"];

  /* Whether the action that took the hand over rides a carrier. */
  riding: boolean;

  /* The film second it starts. */
  start: number;

  /* The film second its carry is captured at. */
  captured: number;

  /* Whether it rides at the second it is captured at. */
  opens: boolean;

  /* The film second it stops riding. */
  end: number;
}
